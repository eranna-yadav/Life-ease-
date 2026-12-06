import { store, upsert, remove } from '../store/store';
import type { ActivityType } from '../store/types';
import { todayKey, daysAgoKey } from './util';
import { BADGES } from '../data/moods';

export function logActivity(profileId: string, type: ActivityType, title: string, refId?: string) {
  return upsert('activity_logs', { profileId, type, title, refId, date: todayKey() });
}

export function undoActivity(profileId: string, refId: string) {
  const l = store.get().activity_logs.find((x) => !x.deleted && x.profileId === profileId && x.refId === refId && x.date === todayKey());
  if (l) remove('activity_logs', l.id);
}

export function computeProgress(profileId: string) {
  const s = store.get();
  const logs = s.activity_logs.filter((l) => !l.deleted && l.profileId === profileId);
  const days = new Set(logs.map((l) => l.date));
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    if (days.has(daysAgoKey(i))) streak++;
    else if (i > 0) break; // today may still be empty — no penalty
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const key = daysAgoKey(6 - i);
    return { key, count: logs.filter((l) => l.date === key).length };
  });
  const total = logs.length;
  const guides = logs.filter((l) => l.type === 'guide_complete').length;
  const moods = s.mood_entries.filter((m) => !m.deleted && m.profileId === profileId).length;
  const water = logs.filter((l) => l.type === 'water').length;
  const value = { total, streak, guides, mood: moods, water };
  const badges = BADGES.map((b) => ({ ...b, earned: value[b.kind] >= b.need, progress: Math.min(1, value[b.kind] / b.need) }));
  const stars = logs.filter((l) => l.type !== 'mood_logged').length;
  return { total, streak, week, badges, stars, today: logs.filter((l) => l.date === todayKey()).length, waterToday: logs.filter((l) => l.type === 'water' && l.date === todayKey()).length };
}
