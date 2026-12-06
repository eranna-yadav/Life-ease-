/* Cloud synchronisation between the on-device store and Cloud Firestore.
 *
 * Every document carries: ownerUid, profileId, sharedWith[] (uids allowed to read,
 * derived ONLY from consented, approved family links), createdAt/updatedAt.
 * Firestore offline persistence queues writes while offline (Offline Lifeline). */
import {
  collection, doc, onSnapshot, query, where, writeBatch, setDoc, updateDoc, arrayUnion, serverTimestamp, type Unsubscribe,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from './firebase';
import { store, mergeRemote } from '../store/store';
import type { Base, CollectionName, FamilyLink, ItemOf, SharePermission, FamilyGroup } from '../store/types';

const SYNCED: CollectionName[] = [
  'routines', 'tasks', 'reminders', 'appointments', 'trusted_contacts', 'activity_logs', 'food_preferences', 'saved_memories',
  'mood_entries', 'assistance_requests', 'smart_devices', 'notes', 'safe_home_sessions', 'family_links',
];

/** Which permission makes a collection visible to an approved family member. Unlisted = never shared. */
const SHARE_MAP: Partial<Record<CollectionName, SharePermission>> = {
  activity_logs: 'progress', routines: 'progress', tasks: 'progress', mood_entries: 'mood', reminders: 'reminders',
  appointments: 'appointments', notes: 'notes', food_preferences: 'food', assistance_requests: 'sos',
};

let myUid: string | null = null;
let unsubs: Unsubscribe[] = [];
let offChange: (() => void) | null = null;
export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';
let status: SyncStatus = 'local';
const statusListeners = new Set<(s: SyncStatus) => void>();
const setStatus = (s: SyncStatus) => { status = s; statusListeners.forEach((l) => l(s)); };
export const getSyncStatus = () => status;
export const onSyncStatus = (l: (s: SyncStatus) => void) => { statusListeners.add(l); return () => { statusListeners.delete(l); }; };

function sharedWithFor(col: CollectionName, item: Base): string[] {
  if (col === 'family_links') {
    const l = item as unknown as FamilyLink;
    return l.remoteUid && l.status !== 'revoked' ? [l.remoteUid] : [];
  }
  const perm = SHARE_MAP[col];
  if (!perm) return [];
  if (col === 'mood_entries' && !(item as unknown as { shareWithFamily?: boolean }).shareWithFamily) return [];
  if (col === 'notes' && !(item as unknown as { shareWithFamily?: boolean }).shareWithFamily) return [];
  const links = store.get().family_links.filter(
    (l) => !l.deleted && l.status === 'approved' && l.remoteUid && l.ownerProfileId === item.profileId && l.permissions.includes(perm),
  );
  const uids = links.map((l) => l.remoteUid!) ;
  // A caregiver who created a reminder for someone keeps read access to it.
  if (item._ownerUid && myUid && item._ownerUid !== myUid) uids.push(myUid);
  return [...new Set(uids)];
}

/** Data minimisation: strip fields that must stay on-device before upload. */
function toCloud(col: CollectionName, item: Base) {
  const { _ownerUid, ...rest } = item as Base & Record<string, unknown>;
  const ownerUid = _ownerUid || myUid;
  const profileId = item.profileId.startsWith('remote:') ? item.profileId.split(':')[2] : item.profileId;
  const profile = store.get().profiles.find((p) => p.id === profileId);
  const data: Record<string, unknown> = { ...rest, profileId, ownerUid, sharedWith: sharedWithFor(col, item), syncedAt: serverTimestamp() };
  // Children's free-text feelings stay on the device.
  if (col === 'mood_entries' && profile?.mode === 'kids') delete data.note;
  return data;
}

async function pushItem(col: CollectionName, item: Base) {
  if (!db || !myUid) return;
  try {
    await setDoc(doc(db, col, item.id), toCloud(col, item), { merge: true });
    setStatus('synced');
  } catch (e) {
    console.warn('sync push failed', col, e);
    setStatus('error');
  }
}

async function pushAll() {
  if (!db || !myUid) return;
  const s = store.get();
  const ops: [CollectionName, Base][] = [];
  for (const col of SYNCED) for (const it of s[col] as unknown as Base[]) if (!it._ownerUid) ops.push([col, it]);
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    for (const [col, it] of ops.slice(i, i + 400)) batch.set(doc(db, col, it.id), toCloud(col, it), { merge: true });
    await batch.commit();
  }
  await setDoc(doc(db, 'users', myUid), {
    uid: myUid,
    profiles: s.profiles.map(({ id, name, mode, avatar, language }) => ({ id, name, mode, avatar, language })),
    updatedAt: Date.now(),
  }, { merge: true });
  await setDoc(doc(db, 'user_settings', myUid), { ...s.settings, ownerUid: myUid, updatedAt: Date.now() }, { merge: true });
}

export async function startSync(uid: string) {
  if (!db) return;
  stopSync();
  myUid = uid;
  setStatus('syncing');
  const firestore = db;
  for (const col of SYNCED) {
    // Own records
    unsubs.push(onSnapshot(query(collection(firestore, col), where('ownerUid', '==', uid)), (snap) => {
      mergeRemote(col, snap.docs.map((d) => {
        const { ownerUid: _o, sharedWith: _s, syncedAt: _t, ...data } = d.data();
        return data as ItemOf<typeof col>;
      }));
      setStatus('synced');
    }, () => setStatus('error')));
    // Records family members consented to share with me
    unsubs.push(onSnapshot(query(collection(firestore, col), where('sharedWith', 'array-contains', uid)), (snap) => {
      mergeRemote(col, snap.docs.filter((d) => d.data().ownerUid !== uid).map((d) => {
        const { ownerUid, sharedWith: _s, syncedAt: _t, ...data } = d.data();
        return { ...data, profileId: `remote:${ownerUid}:${data.profileId}`, _ownerUid: ownerUid } as ItemOf<typeof col>;
      }));
    }));
  }
  try {
    await pushAll();
    setStatus('synced');
  } catch (e) {
    console.warn(e);
    setStatus('error');
  }
  offChange = store.onChange((col, item) => {
    if ((SYNCED as string[]).includes(col) && item) {
      const it = item as Base;
      // Re-share dependent records whenever sharing permissions change.
      if (col === 'family_links') void pushAll();
      else void pushItem(col as CollectionName, it);
    }
    if ((col === 'settings' || col === 'profiles') && myUid) void pushAll();
  });
}

export function stopSync() {
  unsubs.forEach((u) => u());
  unsubs = [];
  offChange?.();
  offChange = null;
  myUid = null;
  setStatus('local');
}

/* ---------------- Family groups (remote, consent-based) ---------------- */

const makeCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');

export async function createFamilyGroup(uid: string, name: string, ownerName: string): Promise<FamilyGroup> {
  if (!db) throw new Error('Firebase not configured');
  const ref = doc(collection(db, 'family_groups'));
  const g: FamilyGroup = {
    id: ref.id, name, ownerUid: uid, inviteCode: makeCode(), memberUids: [uid],
    members: { [uid]: { name: ownerName, status: 'approved', joinedAt: Date.now() } }, createdAt: Date.now(), updatedAt: Date.now(),
  };
  await setDoc(ref, g);
  return g;
}

/** Ask to join a group (server-side lookup by code). The owner must approve before anything is shared. */
export async function requestJoin(code: string, myName: string) {
  if (!functions) throw new Error('Firebase not configured');
  const fn = httpsCallable<{ code: string; name: string }, { groupId: string; name: string }>(functions, 'requestFamilyJoin');
  return (await fn({ code: code.trim().toUpperCase(), name: myName })).data;
}

export async function approveMember(groupId: string, memberUid: string) {
  if (!db) throw new Error('Firebase not configured');
  await updateDoc(doc(db, 'family_groups', groupId), { [`members.${memberUid}.status`]: 'approved', memberUids: arrayUnion(memberUid), updatedAt: Date.now() });
}

export function watchFamilyGroups(uid: string, cb: (groups: FamilyGroup[]) => void) {
  if (!db) return () => {};
  const found: Record<string, FamilyGroup[]> = { m: [], p: [] };
  const emit = () => cb([...new Map([...found.m, ...found.p].map((g) => [g.id, g])).values()]);
  const a = onSnapshot(query(collection(db, 'family_groups'), where('memberUids', 'array-contains', uid)), (snap) => { found.m = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FamilyGroup); emit(); });
  const b = onSnapshot(query(collection(db, 'family_groups'), where('pendingUids', 'array-contains', uid)), (snap) => { found.p = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FamilyGroup); emit(); });
  return () => { a(); b(); };
}

export const remoteLinkId = (ownerUid: string, ownerProfileId: string, memberUid: string) => `${ownerUid}_${ownerProfileId}_${memberUid}`;
export const currentUid = () => myUid;
