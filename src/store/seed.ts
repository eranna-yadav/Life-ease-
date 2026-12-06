import { store, emptyCollections, remove, deleteProfile } from './store';
import type { AppState, Profile } from './types';
import { uid, todayKey, daysAgoKey } from '../lib/util';
import { suggestWeek } from '../data/foods';

/** Profile ids used only by the demo family (created when "Try the demo family" is clicked). */
export const DEMO_PROFILE_IDS = ['p_priya', 'p_aarav', 'p_ajji'] as const;
export const isDemoProfile = (id: string) => (DEMO_PROFILE_IDS as readonly string[]).includes(id);
/** The demo family is its own household: demo profiles only see each other, and your own profiles never see the demo ones. */
export const sameHousehold = (a: string, b: string) => isDemoProfile(a) === isDemoProfile(b);

/** Removes the demo family and all of its sample data. The user's own profiles are untouched. */
export function removeDemoFamily() {
  const s = store.get();
  for (const k of Object.keys(emptyCollections()) as (keyof ReturnType<typeof emptyCollections>)[]) {
    for (const item of s[k] as { id: string; profileId: string; deleted?: boolean }[]) {
      if (isDemoProfile(item.profileId) && !item.deleted) remove(k, item.id);
    }
  }
  DEMO_PROFILE_IDS.forEach((id) => deleteProfile(id));
}

/** Loads a demo family so judges can explore every feature immediately. */
export function loadDemoFamily() {
  const now = Date.now();
  const mk = (p: Omit<Profile, 'createdAt' | 'updatedAt'>): Profile => ({ ...p, createdAt: now, updatedAt: now });
  const priya = mk({ id: 'p_priya', name: 'Priya', mode: 'caregiver', avatar: '👩', ageGroup: 'adult', language: 'en' });
  const aarav = mk({ id: 'p_aarav', name: 'Aarav', mode: 'kids', avatar: '🦁', ageGroup: 'child', language: 'en', guardianId: 'p_priya' });
  const ajji = mk({ id: 'p_ajji', name: 'Lakshmi Ajji', mode: 'elderly', avatar: '👵', ageGroup: 'senior', language: 'kn' });

  const c = emptyCollections();
  const base = (profileId: string) => ({ id: uid(), profileId, createdAt: now, updatedAt: now });
  const t = (title: string, icon: string, time?: string, guideId?: string) => ({ id: uid('t'), title, icon, time, guideId });

  c.routines.push(
    { ...base(aarav.id), name: 'Morning routine', period: 'morning', icon: '🌅', createdBy: priya.id, tasks: [t('Wake up & stretch', '⏰', '06:45'), t('Brush teeth', '🪥', '06:55', 'brush-teeth'), t('Bath & get dressed', '🛁', '07:05'), t('Eat breakfast', '🥣', '07:25'), t('Wash hands', '🧼', '07:40', 'wash-hands')] },
    { ...base(aarav.id), name: 'School preparation', period: 'school', icon: '🎒', createdBy: priya.id, tasks: [t('Pack school bag', '🎒', '07:45', 'pack-bag'), t('Lunch box & water bottle', '🍱', '07:50'), t('Shoes & ID card', '👟', '07:55')] },
    { ...base(aarav.id), name: 'Bedtime routine', period: 'bedtime', icon: '🌙', createdBy: priya.id, tasks: [t('Put toys away', '🧸', '20:15'), t('Brush teeth', '🪥', '20:25', 'brush-teeth'), t('Story time', '📖', '20:35'), t('Lights off', '😴', '20:50', 'bedtime')] },
    { ...base(ajji.id), name: 'Daily activities', period: 'daily', icon: '🌼', createdBy: ajji.id, tasks: [t('Morning walk in the garden', '🚶‍♀️', '06:30'), t('Prayer & breathing', '🙏', '07:00'), t('Breakfast', '🍚', '08:00'), t('Call grandson Aarav', '📞', '17:00', 'video-call'), t('Evening tea & rest', '🍵', '18:00')] },
  );
  c.tasks.push(
    { ...base(aarav.id), title: 'Maths worksheet page 12', subject: 'Maths', due: todayKey(), time: '17:00', done: false, kind: 'homework' },
    { ...base(aarav.id), title: 'Read Kannada lesson 4', subject: 'Kannada', due: todayKey(), time: '17:30', done: false, kind: 'homework' },
    { ...base(aarav.id), title: 'Science – plants', subject: 'Science', time: '18:00', done: false, kind: 'study' },
  );
  const all = [0, 1, 2, 3, 4, 5, 6];
  c.reminders.push(
    { ...base(ajji.id), kind: 'medicine', title: 'BP tablet (from Dr. Rao)', time: '08:30', days: all, dose: '1 tablet after breakfast', verifiedBy: 'Dr. Rao (entered by Priya)', enabled: true, createdBy: priya.id },
    { ...base(ajji.id), kind: 'medicine', title: 'Vitamin D', time: '13:30', days: [0], dose: '1 sachet with milk', verifiedBy: 'Dr. Rao (entered by Priya)', enabled: true, createdBy: priya.id },
    { ...base(ajji.id), kind: 'water', title: 'Drink a glass of water', time: '11:00', days: all, enabled: true, createdBy: ajji.id },
    { ...base(ajji.id), kind: 'meal', title: 'Lunch time', time: '13:00', days: all, enabled: true, createdBy: ajji.id },
    { ...base(aarav.id), kind: 'wake', title: 'Time to wake up!', time: '06:45', days: [1, 2, 3, 4, 5], enabled: true, createdBy: priya.id },
    { ...base(aarav.id), kind: 'water', title: 'Water break 💧', time: '16:30', days: all, enabled: true, createdBy: priya.id },
    { ...base(aarav.id), kind: 'bedtime', title: 'Bedtime routine', time: '20:15', days: all, enabled: true, createdBy: priya.id },
  );
  const d = (n: number) => { const x = new Date(); x.setDate(x.getDate() + n); return todayKey(x); };
  c.appointments.push(
    { ...base(ajji.id), title: 'Eye check-up', date: d(2), time: '10:30', location: 'Nethra Eye Clinic, Jayanagar', withWhom: 'Dr. Meera' },
    { ...base(aarav.id), title: 'Parent-teacher meeting', date: d(5), time: '15:00', location: 'School', withWhom: 'Class teacher' },
  );
  for (const p of [aarav, ajji]) {
    c.trusted_contacts.push(
      { ...base(p.id), name: 'Priya (Amma)', relation: p.id === ajji.id ? 'Daughter-in-law' : 'Mother', phone: '+919800000001', notifyOnSOS: true, notifyOnMissedCheckin: true },
      { ...base(p.id), name: 'Ravi (Appa)', relation: p.id === ajji.id ? 'Son' : 'Father', phone: '+919800000002', notifyOnSOS: true, notifyOnMissedCheckin: false },
      { ...base(p.id), name: 'Emergency 112', relation: 'Emergency services (India)', phone: '112', isEmergencyService: true, notifyOnSOS: false, notifyOnMissedCheckin: false },
    );
  }
  c.saved_memories.push(
    { ...base(ajji.id), item: 'Reading glasses', location: 'Bedside drawer, top shelf', note: 'Spare pair in the blue pouch' },
    { ...base(ajji.id), item: 'House keys', location: 'Entrance shelf, brass bowl' },
    { ...base(ajji.id), item: 'Aadhaar & pension documents', location: 'Study cupboard, red file' },
    { ...base(ajji.id), item: 'BP monitor', location: 'Living room cabinet, left side' },
    { ...base(aarav.id), item: 'Cricket bat', location: 'Behind the bedroom door' },
    { ...base(aarav.id), item: 'School ID card', location: 'Front pocket of school bag' },
  );
  const prefBase = { vegetarian: true, eggetarian: false, allergies: [] as string[], dislikes: [] as string[], region: 'south' as const, waterGoal: 8 };
  c.food_preferences.push(
    { ...base(ajji.id), ...prefBase, plan: suggestWeek(prefBase) },
    { ...base(aarav.id), ...prefBase, eggetarian: true, allergies: ['peanut'], waterGoal: 6, plan: suggestWeek({ ...prefBase, eggetarian: true, allergies: ['peanut'] }) },
  );
  c.smart_devices.push(
    { ...base(ajji.id), name: 'Bedroom light', room: 'Bedroom', type: 'light', on: false, level: 70, simulated: true },
    { ...base(ajji.id), name: 'Ceiling fan', room: 'Living room', type: 'fan', on: true, level: 3, simulated: true },
    { ...base(ajji.id), name: 'Night lamp', room: 'Hallway', type: 'light', on: true, level: 30, simulated: true },
    { ...base(ajji.id), name: 'Geyser plug', room: 'Bathroom', type: 'plug', on: false, simulated: true },
    { ...base(ajji.id), name: 'Front door', room: 'Entrance', type: 'door', on: true, simulated: true },
  );
  c.notes.push({ ...base(ajji.id), title: 'Pension day', body: 'Visit the bank on the 1st with Ravi.', shareWithFamily: true });
  // Some history for the Independence Journey
  const logs: [string, string, number][] = [[aarav.id, 'Brush teeth', 1], [aarav.id, 'Pack school bag', 1], [aarav.id, 'Eat breakfast', 2], [aarav.id, 'Brush teeth', 2], [aarav.id, 'Story time', 3], [ajji.id, 'Morning walk in the garden', 1], [ajji.id, 'Prayer & breathing', 1], [ajji.id, 'Breakfast', 2], [ajji.id, 'Call grandson Aarav', 3]];
  for (const [pid, title, ago] of logs) c.activity_logs.push({ ...base(pid), type: 'task_complete', title, date: daysAgoKey(ago), refId: 'hist' });
  c.mood_entries.push({ ...base(ajji.id), mood: 'happy', note: 'Aarav called me', shareWithFamily: true, createdAt: now - 86400000 });
  // Consent-based sharing (granted by each person / the child's guardian)
  c.family_links.push(
    { ...base(ajji.id), ownerProfileId: ajji.id, memberProfileId: priya.id, status: 'approved', permissions: ['progress', 'mood', 'reminders', 'appointments', 'sos', 'manage_reminders', 'notes'] },
    { ...base(aarav.id), ownerProfileId: aarav.id, memberProfileId: priya.id, status: 'approved', permissions: ['progress', 'reminders', 'appointments', 'sos', 'manage_reminders', 'food'] },
  );

  store.set((s: AppState) => {
    const keep = s.profiles.filter((p) => !['p_priya', 'p_aarav', 'p_ajji'].includes(p.id));
    const merged = { ...s, profiles: [...keep, priya, aarav, ajji] } as AppState;
    for (const k of Object.keys(c) as (keyof typeof c)[]) {
      const demoIds = new Set(['p_priya', 'p_aarav', 'p_ajji']);
      (merged[k] as unknown[]) = [...(s[k] as { profileId: string }[]).filter((x) => !demoIds.has(x.profileId)), ...(c[k] as unknown[])];
    }
    return merged;
  });
  return { priya, aarav, ajji };
}

/** Starter content for a brand-new profile. */
export function starterFor(profile: Profile) {
  const now = Date.now();
  const base = { profileId: profile.id, createdAt: now, updatedAt: now };
  const t = (title: string, icon: string, time?: string, guideId?: string) => ({ id: uid('t'), title, icon, time, guideId });
  store.set((s) => {
    const next = { ...s };
    if (profile.mode === 'kids') {
      next.routines = [...s.routines, { ...base, id: uid(), name: 'Morning routine', period: 'morning', icon: '🌅', createdBy: profile.id, tasks: [t('Wake up', '⏰', '07:00'), t('Brush teeth', '🪥', '07:10', 'brush-teeth'), t('Get dressed', '👕', '07:20'), t('Breakfast', '🥣', '07:30')] }];
    } else if (profile.mode === 'elderly') {
      next.routines = [...s.routines, { ...base, id: uid(), name: 'Daily activities', period: 'daily', icon: '🌼', createdBy: profile.id, tasks: [t('Morning walk', '🚶', '07:00'), t('Breakfast', '🍚', '08:00'), t('Afternoon rest', '🛋️', '14:00')] }];
    }
    next.trusted_contacts = [...s.trusted_contacts, { ...base, id: uid(), name: 'Emergency 112', relation: 'Emergency services (India)', phone: '112', isEmergencyService: true, notifyOnSOS: false, notifyOnMissedCheckin: false }];
    return next;
  });
}
