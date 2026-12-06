import { describe, it, expect, beforeEach } from 'vitest';
import { store } from '../store/store';
import { loadDemoFamily, removeDemoFamily } from '../store/seed';
import { saveProfile, initialState, emptyCollections } from '../store/store';
import { offlineEase } from '../lib/offlineEase';
import { searchMemories, getNextTask, buildAiContext } from '../lib/easeContext';
import { dishAllowed, DISHES, suggestWeek, dishById } from '../data/foods';
import { parseDeviceCommand } from '../features/smarthome/SmartHome';
import { computeProgress, logActivity } from '../lib/activity';
import { translate } from '../i18n';
import en from '../i18n/en';
import kn from '../i18n/kn';
import hi from '../i18n/hi';

let fam: ReturnType<typeof loadDemoFamily>;
beforeEach(() => { store.reset(); fam = loadDemoFamily(); });

describe('Where Did I Keep It?', () => {
  it('finds glasses from English, Kannada and Hindi questions', () => {
    expect(searchMemories(fam.ajji.id, 'Where did I keep my glasses?')[0].item).toBe('Reading glasses');
    expect(searchMemories(fam.ajji.id, 'ನನ್ನ ಕನ್ನಡಕ ಎಲ್ಲಿ ಇಟ್ಟೆ?')[0].item).toBe('Reading glasses');
    expect(searchMemories(fam.ajji.id, 'मेरा चश्मा कहाँ है')[0].item).toBe('Reading glasses');
  });
  it('EASE answers from saved data only and says it cannot track objects', () => {
    const r = offlineEase('Where did I keep my glasses?', fam.ajji, 'en');
    expect(r.text).toContain('Bedside drawer');
    expect(r.text).toMatch(/can’t see or track/);
    expect(offlineEase('where is my passport?', fam.ajji, 'en').intent).toBe('belongings');
  });
  it('profiles cannot see each other’s belongings', () => {
    expect(searchMemories(fam.aarav.id, 'glasses')).toHaveLength(0);
  });
});

describe('EASE safety', () => {
  it('routes emergencies to SOS', () => {
    const r = offlineEase('I fell down and my leg is bleeding', fam.ajji, 'en');
    expect(r.safety).toBe(true);
    expect(r.actions?.[0]).toEqual({ type: 'sos' });
  });
  it('never gives dose advice', () => {
    const r = offlineEase('Should I take an extra BP tablet?', fam.ajji, 'en');
    expect(r.intent).toBe('med_advice');
    expect(r.text).toMatch(/can’t advise/);
  });
  it('lists medicines exactly as entered', () => {
    const r = offlineEase('what medicine today', fam.ajji, 'en');
    expect(r.text).toContain('1 tablet after breakfast');
  });
  it('responds kindly to loneliness and suggests a trusted person', () => {
    const r = offlineEase('I feel lonely', fam.ajji, 'en');
    expect(r.intent).toBe('mood_lonely');
    expect(r.text).toContain('Priya');
  });
  it('switches to Kannada and re-answers', () => {
    offlineEase('What should I do next?', fam.aarav, 'en');
    const r = offlineEase('Can you explain this in Kannada?', fam.aarav, 'en');
    expect(r.lang).toBe('kn');
    expect(r.text).toMatch(/ಕನ್ನಡ/);
  });
  it('explains the next routine step', () => {
    expect(getNextTask(fam.aarav.id)).not.toBeNull();
    expect(offlineEase('What should I do next?', fam.aarav, 'en').intent).toBe('next');
  });
});

describe('AI context is minimal', () => {
  it('does not include phone numbers or address', () => {
    const json = JSON.stringify(buildAiContext(fam.ajji, 'glasses'));
    expect(json).not.toMatch(/\+91/);
    expect(json).toContain('Reading glasses');
  });
});

describe('Food planner', () => {
  it('respects vegetarian and allergy preferences', () => {
    const pref = { vegetarian: true, eggetarian: false, allergies: ['peanut'], dislikes: [], region: 'any' };
    expect(dishAllowed(dishById('fish-curry')!, pref)).toBe(false);
    expect(dishAllowed(dishById('poha')!, pref)).toBe(false);
    const week = suggestWeek(pref);
    for (const day of Object.values(week)) for (const id of Object.values(day)) expect(dishAllowed(DISHES.find((d) => d.id === id)!, pref)).toBe(true);
  });
});

describe('Smart home voice parser (simulated)', () => {
  it('parses on/off commands', () => {
    const devices = store.get().smart_devices;
    expect(parseDeviceCommand('turn on bedroom light', devices)).toMatchObject({ on: true, device: { name: 'Bedroom light' } });
    expect(parseDeviceCommand('switch off the ceiling fan', devices)).toMatchObject({ on: false, device: { name: 'Ceiling fan' } });
    expect(parseDeviceCommand('hello', devices)).toBeNull();
  });
});

describe('Independence Journey', () => {
  it('counts activities and awards badges without penalties', () => {
    const before = computeProgress(fam.aarav.id);
    logActivity(fam.aarav.id, 'task_complete', 'Brush teeth', 'x');
    const after = computeProgress(fam.aarav.id);
    expect(after.total).toBe(before.total + 1);
    expect(after.badges.find((b) => b.id === 'first-step')?.earned).toBe(true);
  });
});

describe('i18n', () => {
  it('Kannada and Hindi cover every English key', () => {
    const missingKn = Object.keys(en).filter((k) => !(k in kn));
    const missingHi = Object.keys(en).filter((k) => !(k in hi));
    expect(missingKn).toEqual([]);
    expect(missingHi).toEqual([]);
  });
  it('interpolates variables', () => {
    expect(translate('en', 'sos_confirmCall', { name: 'Priya' })).toBe('Call Priya now?');
  });
});

describe('Language detection', () => {
  it('does not mistake ಕನ್ನಡಕ (glasses) for a language switch and answers in Kannada', () => {
    const r = offlineEase('ನನ್ನ ಕನ್ನಡಕ ಎಲ್ಲಿ ಇಟ್ಟೆ?', fam.ajji, 'en');
    expect(r.intent).toBe('belongings');
    expect(r.lang).toBe('kn');
    expect(r.text).toContain('ನೀವು ಉಳಿಸಿದ್ದು');
  });
});

describe('demo family', () => {
  it('is absent until loaded, and removal keeps the user\'s own profiles', () => {
    expect(initialState().profiles).toHaveLength(0);
    const mine = saveProfile({ name: 'Meera', mode: 'kids', avatar: '🐯', ageGroup: 'child', language: 'en' });
    removeDemoFamily();
    const s = store.get();
    expect(s.profiles.map((p) => p.id)).toEqual([mine.id]);
    const demo = new Set(['p_priya', 'p_aarav', 'p_ajji']);
    const live = (Object.keys(emptyCollections()) as (keyof ReturnType<typeof emptyCollections>)[])
      .flatMap((k) => (s[k] as { profileId: string; deleted?: boolean }[]).filter((x) => !x.deleted && demo.has(x.profileId)));
    expect(live).toHaveLength(0);
  });
});

describe('profile special title', () => {
  it('builds a kind title from interests, mode and age, in each language', async () => {
    const { profileTitle, titleSuggestions } = await import('../data/interests');
    const kid = { mode: 'kids' as const, ageBand: '6–8', interests: ['space', 'drawing'] };
    expect(profileTitle(kid, 'en')?.text).toBe('Space Buddy');
    expect(profileTitle({ ...kid, titleIndex: 1 }, 'en')?.text).toBe('Art Buddy');
    expect(profileTitle({ mode: 'elderly', interests: ['gardening'] }, 'en')?.text).toBe('Garden Guru');
    expect(profileTitle({ mode: 'elderly', interests: ['gardening'] }, 'kn')?.text).toBe('ತೋಟದ ಗುರು');
    expect(profileTitle({ mode: 'caregiver' }, 'hi')?.text).toBe('स्नेही कप्तान');
    expect(profileTitle({ ...kid, titleMode: 'off' }, 'en')).toBeNull();
    expect(profileTitle({ ...kid, titleMode: 'custom', customTitle: 'Rocket Ranger' }, 'en')?.text).toBe('Rocket Ranger');
    // "Try another" cycles through every interest × role combination and wraps around.
    const n = titleSuggestions(kid).length;
    expect(n).toBe(6);
    expect(profileTitle({ ...kid, titleIndex: n }, 'en')?.text).toBe('Space Buddy');
  });
});

describe('demo household separation', () => {
  it('keeps demo profiles and your own profiles apart', async () => {
    const { sameHousehold } = await import('../store/seed');
    const mine = saveProfile({ name: 'Meera', mode: 'kids', avatar: '🐯', ageGroup: 'child', language: 'en' });
    expect(sameHousehold(fam.ajji.id, fam.priya.id)).toBe(true);
    expect(sameHousehold(fam.ajji.id, mine.id)).toBe(false);
    expect(sameHousehold(mine.id, 'p_other_own')).toBe(true);
  });
});
