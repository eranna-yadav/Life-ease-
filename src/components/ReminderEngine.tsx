import { useEffect, useRef, useState } from 'react';
import { BellRing } from 'lucide-react';
import { store, upsert, useSettings } from '../store/store';
import type { Reminder, SafeHomeSession } from '../store/types';
import { Modal, Button } from './ui';
import { useT, speechLang } from '../i18n';
import { nowHM, todayKey, formatTime } from '../lib/util';
import { showLocalNotification, beep } from '../lib/notify';
import { speak } from '../lib/voice';
import { logActivity } from '../lib/activity';
import { firebaseConfigured } from '../lib/firebase';
import { currentUser } from '../lib/auth';
import { openSOS } from './SOS';
import { playSound, stopSound, soundOf } from '../lib/sounds';
import { nativeRemindersActive, snoozeNative } from '../lib/nativeAlarms';

const FIRED_KEY = 'life-ease-fired';
const loadFired = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(FIRED_KEY) || '{}'); } catch { return {}; } };
const kindEmoji: Record<string, string> = { medicine: '💊', water: '💧', meal: '🍽️', wake: '⏰', hygiene: '🪥', school: '🎒', bedtime: '🌙', custom: '🔔' };

/** Rings the reminder's chosen sound; wake-up alarms loop (and the sunrise tune starts softly). */
const ring = (r: Reminder) => {
  const snd = soundOf(r);
  void playSound(snd, { loop: r.kind === 'wake', gentle: r.kind === 'wake' && snd === 'sunrise' }).then((ok) => { if (!ok) beep(); });
};

type Due = { kind: 'reminder'; r: Reminder; profileName: string } | { kind: 'appointment'; title: string; when: string } | { kind: 'checkin'; s: SafeHomeSession };

/** Checks reminders, appointments and Safe-at-Home check-ins while the app is open. */
export function ReminderEngine() {
  const { t, lang } = useT();
  const settings = useSettings();
  const [queue, setQueue] = useState<Due[]>([]);
  const snoozed = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!settings.remindersEnabled) return;
    const tick = () => {
      const s = store.get();
      const fired = loadFired();
      const today = todayKey();
      const hm = nowHM();
      const day = new Date().getDay();
      const add: Due[] = [];
      const profileIds = new Set(s.profiles.map((p) => p.id));
      for (const r of nativeRemindersActive() ? [] : s.reminders) {
        if (r.deleted || !r.enabled || !profileIds.has(r.profileId) || !r.days.includes(day)) continue;
        const key = `${today}:${r.id}`;
        const snoozeUntil = snoozed.current[r.id];
        const due = r.time === hm || (snoozeUntil && Date.now() >= snoozeUntil);
        if (due && (!fired[key] || (snoozeUntil && Date.now() >= snoozeUntil))) {
          fired[key] = Date.now();
          delete snoozed.current[r.id];
          const p = s.profiles.find((x) => x.id === r.profileId);
          add.push({ kind: 'reminder', r, profileName: p?.name || '' });
        }
      }
      for (const a of s.appointments) {
        if (a.deleted || a.date !== today) continue;
        const [h, m] = a.time.split(':').map(Number);
        const at = new Date(); at.setHours(h, m, 0, 0);
        const mins = (at.getTime() - Date.now()) / 60000;
        const key = `${today}:appt:${a.id}`;
        if (mins <= 60 && mins > 0 && !fired[key]) { fired[key] = Date.now(); add.push({ kind: 'appointment', title: a.title, when: formatTime(a.time) }); }
      }
      for (const sess of s.safe_home_sessions) {
        if (sess.deleted || sess.endedAt || sess.missed) continue;
        if (Date.now() > sess.nextCheckInAt + 5 * 60000) {
          // Missed: 5-minute grace period has passed.
          upsert('safe_home_sessions', { ...sess, missed: true });
          // With cloud sync, the scheduled `checkMissedCheckins` function alerts caregivers (works even if this
          // device is off) and records the real delivery result. Without it, we record that alerts were unavailable.
          if (sess.notifyCaregivers && !(firebaseConfigured && currentUser())) {
            upsert('assistance_requests', { profileId: sess.profileId, type: 'missed_checkin', status: 'notify_unavailable', detail: 'Missed Safe-at-Home check-in (caregiver alerts not connected)' });
          }
          add.push({ kind: 'checkin', s: sess });
        } else if (Date.now() >= sess.nextCheckInAt && !fired[`ci:${sess.id}:${sess.nextCheckInAt}`]) {
          fired[`ci:${sess.id}:${sess.nextCheckInAt}`] = Date.now();
          add.push({ kind: 'checkin', s: sess });
        }
      }
      localStorage.setItem(FIRED_KEY, JSON.stringify(Object.fromEntries(Object.entries(fired).filter(([k]) => k.startsWith(today) || k.startsWith('ci:')))));
      if (add.length) {
        setQueue((q) => [...q, ...add]);
        const rem = add.find((d) => d.kind === 'reminder');
        if (rem?.kind === 'reminder') ring(rem.r); else beep();
        for (const d of add) {
          const title = d.kind === 'reminder' ? `${kindEmoji[d.r.kind]} ${d.r.title}` : d.kind === 'appointment' ? `📅 ${d.title} – ${d.when}` : `🏠 ${t('sah_checkIn')}`;
          void showLocalNotification('LIFE-EASE', title);
          if (store.get().settings.voiceGuidance && !(d.kind === 'reminder' && d.r.kind === 'wake')) speak(d.kind === 'reminder' ? `${d.profileName}, ${d.r.title}${d.r.dose ? '. ' + d.r.dose : ''}` : title, speechLang(lang));
        }
      }
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, [settings.remindersEnabled, lang, t]);

  // Phone alarms (Android app): the system tells us when one fires while the app is open, or when one was tapped.
  useEffect(() => {
    const enqueue = (rid: string, withSound: boolean) => {
      const s = store.get();
      const r = s.reminders.find((x) => x.id === rid && !x.deleted);
      if (!r) return;
      const fired = loadFired();
      fired[`${todayKey()}:${r.id}`] = Date.now();
      localStorage.setItem(FIRED_KEY, JSON.stringify(fired));
      setQueue((q) => (q.some((d) => d.kind === 'reminder' && d.r.id === rid) ? q : [...q, { kind: 'reminder', r, profileName: s.profiles.find((p) => p.id === r.profileId)?.name || '' }]));
      if (withSound) {
        ring(r);
        if (store.get().settings.voiceGuidance && r.kind !== 'wake') speak(`${r.title}${r.dose ? '. ' + r.dose : ''}`, speechLang(lang));
      }
    };
    const onDue = (e: Event) => enqueue((e as CustomEvent).detail.reminderId, true);
    const onOpen = (e: Event) => {
      const { reminderId, done } = (e as CustomEvent).detail as { reminderId: string; done?: boolean };
      if (done) {
        const r = store.get().reminders.find((x) => x.id === reminderId);
        if (r) logActivity(r.profileId, r.kind === 'water' ? 'water' : 'reminder_done', r.title, `rem:${r.id}`);
        return;
      }
      enqueue(reminderId, false);
    };
    window.addEventListener('life-ease-reminder-due', onDue);
    window.addEventListener('life-ease-reminder-open', onOpen);
    return () => { window.removeEventListener('life-ease-reminder-due', onDue); window.removeEventListener('life-ease-reminder-open', onOpen); };
  }, [lang]);
  useEffect(() => () => stopSound(), []);

  const cur = queue[0];
  const dismiss = () => { stopSound(); setQueue((q) => q.slice(1)); };
  if (!cur) return null;
  return (
    <Modal open onClose={dismiss} title={cur.kind === 'reminder' && cur.r.kind === 'wake' ? `⏰ ${t('nav_alarms')}` : t('reminder_due')}>
      <div className="text-center">
        <BellRing className="mx-auto text-teal-600 animate-floaty" size={56} aria-hidden />
        {cur.kind === 'reminder' && (
          <>
            {cur.r.kind === 'wake' ? (
              <div className="my-3">
                <p className="font-display text-6xl font-extrabold text-teal-700 dark:text-teal-300">{formatTime(cur.r.time)}</p>
                <p className="text-2xl font-bold mt-2">{new Date().getHours() < 12 ? '☀️' : '🌙'} {t(new Date().getHours() < 12 ? 'greet_morning' : new Date().getHours() < 17 ? 'greet_afternoon' : 'greet_evening')}{cur.profileName ? `, ${cur.profileName}` : ''}</p>
              </div>
            ) : cur.r.kind === 'medicine' && cur.r.photos?.length ? (
              <div className="my-3 flex justify-center gap-3">
                {cur.r.photos.map((src, i) => <img key={i} src={src} alt={`${cur.r.title} – ${i === 0 ? t('med_photo_strip') : t('med_photo_tablet')}`} className="h-36 w-36 rounded-3xl object-cover border-4 border-teal-200" />)}
              </div>
            ) : (
              <p className="text-6xl my-3" aria-hidden>{kindEmoji[cur.r.kind]}</p>
            )}
            {cur.r.kind !== 'wake' && <p className="text-sm font-bold text-ink-500">{cur.profileName} · {formatTime(cur.r.time)}</p>}
            <p className="font-display text-3xl font-extrabold my-2">{cur.r.title}</p>
            {cur.r.dose && <p className="text-xl">{cur.r.dose}</p>}
            {cur.r.kind === 'medicine' && <p className="text-sm text-ink-500 mt-2">{t('elderly_medDisclaimer')}</p>}
            <div className="mt-6 grid gap-3">
              <Button size="xl" onClick={() => { logActivity(cur.r.profileId, cur.r.kind === 'water' ? 'water' : 'reminder_done', cur.r.title, `rem:${cur.r.id}`); dismiss(); }}>{cur.r.kind === 'wake' ? `⏹️ ${t('alarm_stop')}` : `✅ ${cur.r.kind === 'medicine' ? t('elderly_takenMark') : t('done')}`}</Button>
              <Button size="lg" variant="secondary" onClick={() => {
                const mins = cur.r.snoozeMin ?? 10;
                if (nativeRemindersActive()) void snoozeNative(cur.r.id, mins); else snoozed.current[cur.r.id] = Date.now() + mins * 60000;
                dismiss();
              }}>⏰ {cur.r.kind === 'wake' ? `${t('alarm_snoozeBtn')} ${cur.r.snoozeMin ?? 10} ${t('minutes')}` : t('reminder_snooze')}</Button>
            </div>
          </>
        )}
        {cur.kind === 'appointment' && (
          <>
            <p className="font-display text-3xl font-extrabold my-4">{cur.title}</p>
            <p className="text-xl">{cur.when}</p>
            <Button size="xl" className="mt-6 w-full" onClick={dismiss}>{t('done')}</Button>
          </>
        )}
        {cur.kind === 'checkin' && (
          <>
            <p className="font-display text-2xl font-extrabold my-4">{store.get().safe_home_sessions.find((x) => x.id === cur.s.id)?.missed ? t('sah_missed') : t('sah_title')}</p>
            <div className="grid gap-3">
              <Button size="xl" onClick={() => {
                const s = store.get().safe_home_sessions.find((x) => x.id === cur.s.id)!;
                upsert('safe_home_sessions', { ...s, missed: false, checkins: [...s.checkins, Date.now()], nextCheckInAt: Date.now() + s.checkInEvery * 60000 });
                logActivity(s.profileId, 'checkin', 'Safe-at-Home check-in');
                dismiss();
              }}>✅ {t('sah_checkIn')}</Button>
              <Button size="lg" variant="danger" onClick={() => { dismiss(); openSOS(); }}>SOS</Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
