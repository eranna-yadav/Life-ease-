/* LIFE-EASE Cloud Functions
 *  - easeChat:            secure OpenAI proxy for the EASE assistant (API key never reaches the browser)
 *  - notifyCaregivers:    FCM push to approved caregivers (consent-checked); returns the real delivery count
 *  - requestFamilyJoin:   join a family group by invite code (adds the caller as *pending* only)
 *  - checkMissedCheckins: scheduled; alerts approved caregivers when a Safe-at-Home check-in is missed
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineSecret, defineString } from 'firebase-functions/params';
import { setGlobalOptions, logger } from 'firebase-functions/v2';
import OpenAI from 'openai';
import { screenInput, screenOutput, systemPrompt, type Lang } from './safety';

initializeApp();
const db = getFirestore();
setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const OPENAI_API_KEY = defineSecret('OPENAI_API_KEY');
const OPENAI_MODEL = defineString('OPENAI_MODEL', { default: 'gpt-4o-mini' });

/* ------------------------------ EASE AI ------------------------------ */
interface ChatIn { messages: { role: 'user' | 'assistant'; content: string }[]; language: Lang; context: Record<string, unknown> }

export const easeChat = onCall({ secrets: [OPENAI_API_KEY], timeoutSeconds: 60, memory: '256MiB' }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in to use cloud AI.');
  const { messages, language, context } = (req.data || {}) as ChatIn;
  const lang: Lang = ['en', 'kn', 'hi'].includes(language) ? language : 'en';
  if (!Array.isArray(messages) || !messages.length || messages.length > 12) throw new HttpsError('invalid-argument', 'Bad messages.');
  const clean = messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));
  const last = clean[clean.length - 1];
  if (!last || last.role !== 'user') throw new HttpsError('invalid-argument', 'Last message must be from the user.');

  // 1) Deterministic safety screen — emergencies never depend on the model.
  const pre = screenInput(last.content, lang);
  if (pre) return { reply: pre.reply, lang, safety: true };

  const client = new OpenAI({ apiKey: OPENAI_API_KEY.value() });
  // 2) Moderation check for self-harm / violence the keyword list missed.
  try {
    const mod = await client.moderations.create({ model: 'omni-moderation-latest', input: last.content });
    const cats = mod.results[0]?.categories as unknown as Record<string, boolean> | undefined;
    if (cats && (cats['self-harm'] || cats['self-harm/intent'] || cats['self-harm/instructions'])) return { reply: screenInput('suicide', lang)!.reply, lang, safety: true };
    if (cats && (cats['sexual/minors'] || cats['violence'])) return { reply: screenInput('told me not to tell', lang)!.reply, lang, safety: true };
  } catch (e) {
    logger.warn('moderation unavailable', (e as Error).message);
  }

  // 3) Model call with strict system prompt and minimal context. Conversation content is not logged or stored.
  const mode = typeof context?.mode === 'string' ? context.mode : 'general';
  const completion = await client.chat.completions.create({
    model: OPENAI_MODEL.value(),
    temperature: 0.4,
    max_tokens: 400,
    messages: [{ role: 'system', content: systemPrompt(lang, mode, context) }, ...clean],
  });
  const reply = screenOutput(completion.choices[0]?.message?.content?.trim() || '…');
  return { reply, lang };
});

/* ----------------------- Caregiver notifications ----------------------- */
async function approvedCaregiverTokens(ownerUid: string, profileId: string) {
  const links = await db.collection('family_links')
    .where('ownerUid', '==', ownerUid).where('ownerProfileId', '==', profileId).where('status', '==', 'approved').get();
  const uids = new Set<string>();
  links.forEach((d) => { const l = d.data(); if (Array.isArray(l.permissions) && l.permissions.includes('sos') && l.remoteUid) uids.add(l.remoteUid); });
  const contacts = await db.collection('trusted_contacts').where('ownerUid', '==', ownerUid).where('profileId', '==', profileId).get();
  contacts.forEach((d) => { const c = d.data(); if (c.linkedUid && c.notifyOnSOS && !c.deleted) uids.add(c.linkedUid); });
  const tokens: { uid: string; token: string }[] = [];
  for (const uid of uids) {
    const u = await db.doc(`users/${uid}`).get();
    for (const token of (u.get('fcmTokens') as string[] | undefined) || []) tokens.push({ uid, token });
  }
  return { uids: [...uids], tokens };
}

async function sendAlerts(ownerUid: string, profileId: string, title: string, body: string) {
  const { tokens } = await approvedCaregiverTokens(ownerUid, profileId);
  if (!tokens.length) return { delivered: 0, attempted: 0 };
  const res = await getMessaging().sendEachForMulticast({
    tokens: tokens.map((t) => t.token),
    notification: { title, body },
    data: { url: '/family', type: 'assistance' },
    webpush: { headers: { Urgency: 'high' }, fcmOptions: { link: '/family' } },
  });
  // Remove tokens that are no longer valid.
  await Promise.all(res.responses.map((r, i) => {
    const code = r.error?.code;
    if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token') {
      return db.doc(`users/${tokens[i].uid}`).update({ fcmTokens: FieldValue.arrayRemove(tokens[i].token) });
    }
    return null;
  }));
  return { delivered: res.successCount, attempted: tokens.length };
}

export const notifyCaregivers = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in required.');
  const { type, profileId, message } = (req.data || {}) as { type: string; profileId: string; message: string };
  if (!['emergency', 'unsafe', 'talk', 'missed_checkin', 'quick_help'].includes(type) || typeof profileId !== 'string') throw new HttpsError('invalid-argument', 'Bad request.');
  const title = type === 'emergency' ? '🆘 LIFE-EASE emergency SOS' : type === 'unsafe' ? '⚠️ LIFE-EASE: feeling unsafe' : type === 'missed_checkin' ? '🏠 Missed Safe-at-Home check-in' : '💬 LIFE-EASE help request';
  return sendAlerts(req.auth.uid, profileId, title, String(message || '').slice(0, 200));
});

/* ---------------------------- Family groups ---------------------------- */
export const requestFamilyJoin = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in required.');
  const code = String(req.data?.code || '').trim().toUpperCase();
  const name = String(req.data?.name || 'Family member').slice(0, 60);
  if (!/^[A-Z0-9]{6}$/.test(code)) throw new HttpsError('invalid-argument', 'Invalid code.');
  const snap = await db.collection('family_groups').where('inviteCode', '==', code).limit(1).get();
  if (snap.empty) throw new HttpsError('not-found', 'No family found for that code.');
  const ref = snap.docs[0].ref;
  // Only adds the caller as PENDING. Nothing is shared until the owner approves and each person grants permissions.
  await ref.update({ [`members.${req.auth.uid}`]: { name, status: 'pending', joinedAt: Date.now() }, pendingUids: FieldValue.arrayUnion(req.auth.uid), updatedAt: Date.now() });
  return { groupId: ref.id, name: snap.docs[0].get('name') };
});

/* -------------------- Safe-at-Home missed check-ins -------------------- */
export const checkMissedCheckins = onSchedule('every 5 minutes', async () => {
  const cutoff = Date.now() - 5 * 60 * 1000; // 5-minute grace
  const due = await db.collection('safe_home_sessions').where('notifyCaregivers', '==', true).where('nextCheckInAt', '<', cutoff).limit(200).get();
  for (const doc of due.docs) {
    const s = doc.data();
    if (s.endedAt || s.deleted || (s.missedNotifiedAt && s.missedNotifiedAt >= s.nextCheckInAt)) continue;
    const r = await sendAlerts(s.ownerUid, s.profileId, '🏠 Missed Safe-at-Home check-in', 'A scheduled check-in was missed. Please call to make sure everything is okay.');
    await doc.ref.update({ missed: true, missedNotifiedAt: Date.now() });
    await db.collection('assistance_requests').add({
      ownerUid: s.ownerUid, profileId: s.profileId, sharedWith: s.sharedWith || [], type: 'missed_checkin',
      status: r.delivered > 0 ? 'notified' : 'notify_failed', detail: `Missed check-in · ${r.delivered}/${r.attempted} caregiver devices reached`,
      createdAt: Date.now(), updatedAt: Date.now(),
    });
  }
});
