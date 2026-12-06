import { store } from '../store/store';
import type { Profile, Reminder, Routine, SavedMemory } from '../store/types';
import { hmToMinutes, nowHM, todayKey, normalise } from './util';
import { dishById } from '../data/foods';

export interface NextTask { routine: string; title: string; time?: string; guideId?: string }

export function getNextTask(profileId: string): NextTask | null {
  const s = store.get();
  const done = new Set(s.activity_logs.filter((l) => !l.deleted && l.profileId === profileId && l.date === todayKey() && l.type === 'task_complete').map((l) => l.refId));
  const now = hmToMinutes(nowHM());
  const tasks = s.routines
    .filter((r) => !r.deleted && r.profileId === profileId)
    .flatMap((r: Routine) => r.tasks.map((t) => ({ routine: r.name, ...t, key: `${r.id}:${t.id}` })))
    .filter((t) => !done.has(t.key))
    .sort((a, b) => hmToMinutes(a.time) - hmToMinutes(b.time));
  // Prefer the first undone task whose time has come (or the earliest upcoming one).
  const due = tasks.filter((t) => hmToMinutes(t.time) <= now + 30);
  const pick = due[0] || tasks[0];
  return pick ? { routine: pick.routine, title: pick.title, time: pick.time, guideId: pick.guideId } : null;
}

export function todaysReminders(profileId: string): Reminder[] {
  const day = new Date().getDay();
  return store.get().reminders.filter((r) => !r.deleted && r.profileId === profileId && r.enabled && r.days.includes(day)).sort((a, b) => hmToMinutes(a.time) - hmToMinutes(b.time));
}

const SYN: Record<string, string[]> = {
  glasses: ['glasses', 'spectacles', 'specs', 'ಕನ್ನಡಕ', 'चश्मा', 'ऐनक'],
  keys: ['key', 'keys', 'ಕೀ', 'ಬೀಗದ ಕೈ', 'चाबी'],
  phone: ['phone', 'mobile', 'ಫೋನ್', 'फ़ोन', 'फोन', 'मोबाइल'],
  documents: ['document', 'documents', 'papers', 'aadhaar', 'passport', 'ದಾಖಲೆ', 'कागज़', 'दस्तावेज़'],
  medicine: ['medicine', 'tablets', 'pills', 'ಔಷಧಿ', 'ಮಾತ್ರೆ', 'दवा', 'दवाई'],
  wallet: ['wallet', 'purse', 'ಪರ್ಸ್', 'बटुआ', 'पर्स'],
  remote: ['remote', 'ರಿಮೋಟ್', 'रिमोट'],
};

/** Simple multilingual retrieval over the user's saved belongings. */
export function searchMemories(profileId: string, q: string): SavedMemory[] {
  const items = store.get().saved_memories.filter((m) => !m.deleted && m.profileId === profileId);
  const nq = normalise(q);
  const words = nq.split(' ').filter((w) => w.length > 1);
  const expanded = new Set(words);
  for (const list of Object.values(SYN)) if (list.some((s) => nq.includes(normalise(s)))) list.forEach((s) => expanded.add(normalise(s)));
  const scored = items.map((m) => {
    const hay = normalise(`${m.item} ${m.note || ''}`);
    let score = 0;
    for (const w of expanded) if (w.length > 1 && (hay.includes(w) || (w.length > 3 && w.includes(hay)))) score += w.length;
    return { m, score };
  });
  return scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.m);
}

/** Minimal, purpose-limited context sent to the AI (no phone numbers, addresses or full history). */
export function buildAiContext(profile: Profile, query: string) {
  const s = store.get();
  const day = String(new Date().getDay());
  const food = s.food_preferences.find((f) => f.profileId === profile.id && !f.deleted);
  const meals = food?.plan[day] || {};
  const appts = s.appointments.filter((a) => !a.deleted && a.profileId === profile.id && a.date >= todayKey()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3);
  return {
    firstName: profile.name.split(' ')[0],
    mode: profile.mode,
    localTime: nowHM(),
    nextTask: getNextTask(profile.id),
    remindersToday: todaysReminders(profile.id).map((r) => ({ kind: r.kind, title: r.title, time: r.time, dose: r.kind === 'medicine' ? r.dose : undefined })),
    matchingBelongings: searchMemories(profile.id, query).slice(0, 5).map((m) => ({ item: m.item, location: m.location, note: m.note })),
    allBelongingNames: s.saved_memories.filter((m) => !m.deleted && m.profileId === profile.id).slice(0, 30).map((m) => m.item),
    mealsToday: Object.fromEntries(Object.entries(meals).map(([k, v]) => [k, dishById(v)?.name.en || v])),
    foodPrefs: food ? { vegetarian: food.vegetarian, allergies: food.allergies } : undefined,
    upcomingAppointments: appts.map((a) => ({ title: a.title, date: a.date, time: a.time })),
    trustedPeople: s.trusted_contacts.filter((c) => !c.deleted && c.profileId === profile.id).map((c) => `${c.name} (${c.relation})`).slice(0, 5),
  };
}
export type AiContext = ReturnType<typeof buildAiContext>;
