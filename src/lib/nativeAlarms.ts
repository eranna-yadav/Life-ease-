/* Phone-level reminders and alarms (Android app only).
 * Every enabled reminder is handed to Android's AlarmManager through @capacitor/local-notifications, so it
 * rings at the set time even when LIFE-EASE is closed, the screen is locked or the phone was restarted.
 * (Nothing can ring while a phone is fully switched off.) In a browser the in-app ReminderEngine is used instead. */
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { store } from '../store/store';
import { isDemoProfile } from '../store/seed';
import type { Reminder, ReminderSound } from '../store/types';
import { isNative } from './device';
import { SOUNDS, soundOf, soundFile } from './sounds';
import { formatTime } from './util';

const EMOJI: Record<string, string> = { medicine: '💊', water: '💧', meal: '🍽️', wake: '⏰', hygiene: '🪥', school: '🎒', bedtime: '🌙', custom: '🔔' };
const isAlarm = (r: Reminder) => r.kind === 'wake';
/** Alarm channels start with "le_alarm" (patched plugin: alarm volume + keeps ringing until answered). */
const channelFor = (r: Reminder) => `${isAlarm(r) ? 'le_alarm' : 'le_rem'}_${soundOf(r)}`;

/** Stable 31-bit id per reminder; the last 3 bits hold the weekday (0–6) or 7 for a snooze. */
function baseId(reminderId: string) {
  let h = 2166136261;
  for (let i = 0; i < reminderId.length; i++) h = Math.imul(h ^ reminderId.charCodeAt(i), 16777619);
  return ((h >>> 0) & 0x0fffffff) * 8;
}

let ready: Promise<void> | null = null;
function setup() {
  ready ??= (async () => {
    for (const s of SOUNDS) {
      await LocalNotifications.createChannel({ id: `le_rem_${s.id}`, name: `Reminders – ${s.id}`, importance: 5, sound: s.file, vibration: true, visibility: 1 });
      await LocalNotifications.createChannel({ id: `le_alarm_${s.id}`, name: `Wake-up alarm – ${s.id}`, importance: 5, sound: s.file, vibration: true, visibility: 1 });
    }
    await LocalNotifications.registerActionTypes({ types: [{ id: 'le_rem', actions: [{ id: 'snooze', title: '⏰ Snooze' }, { id: 'done', title: '✅ Done' }] }] });
    await LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
      const rid = a.notification.extra?.reminderId as string | undefined;
      if (!rid) return;
      if (a.actionId === 'snooze') void snoozeNative(rid);
      else window.dispatchEvent(new CustomEvent('life-ease-reminder-open', { detail: { reminderId: rid, done: a.actionId === 'done' } }));
    });
    // While the app is open the in-app pop-up rings instead: stop the system sound so it doesn't play twice.
    await LocalNotifications.addListener('localNotificationReceived', (n) => {
      const rid = n.extra?.reminderId as string | undefined;
      if (!rid || document.visibilityState !== 'visible') return;
      setTimeout(() => void LocalNotifications.removeDeliveredNotifications({ notifications: [{ id: n.id, title: n.title, body: n.body }] }).catch(() => {}), 400);
      window.dispatchEvent(new CustomEvent('life-ease-reminder-due', { detail: { reminderId: rid } }));
    });
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

function wanted(): Reminder[] {
  const s = store.get();
  if (!s.settings.remindersEnabled) return [];
  const local = new Set(s.profiles.filter((p) => !isDemoProfile(p.id)).map((p) => p.id));
  return s.reminders.filter((r) => !r.deleted && r.enabled && r.days.length && local.has(r.profileId));
}

function body(r: Reminder) {
  const name = store.get().profiles.find((p) => p.id === r.profileId)?.name || '';
  return [name, formatTime(r.time), r.dose].filter(Boolean).join(' · ');
}

export async function exactAlarmsAllowed() {
  if (!isNative()) return false;
  try { return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted'; } catch { return true; }
}
export async function askExactAlarms() {
  try { return (await LocalNotifications.changeExactNotificationSetting()).exact_alarm === 'granted'; } catch { return false; }
}
export async function notificationsAllowed() {
  if (!isNative()) return false;
  return (await LocalNotifications.checkPermissions()).display === 'granted';
}
export async function askNotifications() {
  return (await LocalNotifications.requestPermissions()).display === 'granted';
}

let lastKey = '';
let active = false;
/** True once phone-level alarms are scheduled; the in-app timer then leaves reminders to them. */
export const nativeRemindersActive = () => active;
/** Re-schedules all phone alarms to match the saved reminders. Safe to call often. */
export async function syncNativeReminders(force = false) {
  if (!isNative()) return;
  const list = wanted();
  const key = JSON.stringify(list.map((r) => [r.id, r.time, r.days, r.title, r.dose, r.kind, r.sound]));
  if (key === lastKey && !force) return;
  await setup();
  if (!(await notificationsAllowed())) { active = false; return; }
  const exact = await exactAlarmsAllowed();
  const pending = await LocalNotifications.getPending();
  // Keep pending snoozes; replace everything else.
  const drop = pending.notifications.filter((n) => n.id % 8 !== 7);
  if (drop.length) await LocalNotifications.cancel({ notifications: drop.map((n) => ({ id: n.id })) });
  const out: LocalNotificationSchema[] = [];
  for (const r of list) {
    const [hour, minute] = r.time.split(':').map(Number);
    for (const d of r.days) {
      out.push({
        id: baseId(r.id) + d,
        title: `${EMOJI[r.kind] || '🔔'} ${r.title}`,
        body: body(r),
        channelId: channelFor(r),
        sound: soundFile(soundOf(r)),
        actionTypeId: 'le_rem',
        autoCancel: true,
        extra: { reminderId: r.id },
        isExactNotification: exact,
        schedule: { on: { weekday: d + 1, hour, minute }, allowWhileIdle: true },
      });
    }
  }
  if (out.length) await LocalNotifications.schedule({ notifications: out });
  lastKey = key;
  active = true;
}

/** Snooze from the notification (or the in-app pop-up): rings again after the reminder's snooze time. */
export async function snoozeNative(reminderId: string, minutes?: number) {
  if (!isNative()) return;
  const r = store.get().reminders.find((x) => x.id === reminderId);
  if (!r) return;
  await setup();
  const mins = minutes ?? r.snoozeMin ?? 10;
  await LocalNotifications.schedule({ notifications: [{
    id: baseId(r.id) + 7, title: `${EMOJI[r.kind] || '🔔'} ${r.title}`, body: body(r), channelId: channelFor(r), sound: soundFile(soundOf(r)),
    actionTypeId: 'le_rem', autoCancel: true, extra: { reminderId: r.id }, isExactNotification: await exactAlarmsAllowed(),
    schedule: { at: new Date(Date.now() + mins * 60000), allowWhileIdle: true },
  }] });
}

/** Keeps phone alarms in step with the store (call once at start-up). */
export function startNativeReminderSync() {
  if (!isNative()) return;
  let t: ReturnType<typeof setTimeout> | null = null;
  const run = () => { if (t) clearTimeout(t); t = setTimeout(() => void syncNativeReminders().catch(() => {}), 800); };
  run();
  store.subscribe(run);
}

export type { ReminderSound };
