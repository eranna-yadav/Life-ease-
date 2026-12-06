import { useSyncExternalStore, useMemo, useRef } from 'react';
import type { AppState, Base, CollectionName, Collections, ItemOf, Profile, Settings } from './types';
import { uid } from '../lib/util';

const KEY = 'life-ease-state-v1';

export const defaultSettings: Settings = {
  language: 'en',
  theme: 'light',
  fontScale: 1,
  highContrast: false,
  reducedMotion: false,
  voiceGuidance: true,
  voiceNavigation: false,
  largeTargets: false,
  remindersEnabled: true,
  aiCloudEnabled: true,
  emergencyNumber: '112',
  medicalInfo: '',
  homeAddress: '',
  brightnessFollowPhone: true,
  brightness: 0.8,
  micEnabled: true,
  cameraEnabled: true,
};

export const emptyCollections = (): Collections => ({
  routines: [], tasks: [], reminders: [], appointments: [], trusted_contacts: [], activity_logs: [],
  food_preferences: [], saved_memories: [], mood_entries: [], assistance_requests: [], smart_devices: [],
  notes: [], safe_home_sessions: [], family_links: [],
});

export const initialState = (): AppState => ({
  version: 1,
  profiles: [],
  activeProfileId: null,
  settings: { ...defaultSettings },
  familyGroup: null,
  ...emptyCollections(),
});

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return { ...initialState(), ...parsed, settings: { ...defaultSettings, ...(parsed.settings || {}) } };
  } catch {
    return initialState();
  }
}

let state: AppState = typeof localStorage !== 'undefined' ? load() : initialState();
const listeners = new Set<() => void>();
type ChangeListener = (col: CollectionName | 'profiles' | 'settings' | 'familyGroup', item?: unknown) => void;
const changeListeners = new Set<ChangeListener>();

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let dirty = false;
function flush() {
  if (!dirty || typeof localStorage === 'undefined') return;
  dirty = false;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('LIFE-EASE: could not save to device storage', e);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('life-ease-save-failed'));
  }
}
function persist() {
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 80);
}
if (typeof window !== 'undefined') {
  // Never lose the last change when the tab is closed, reloaded or backgrounded.
  window.addEventListener('pagehide', flush);
  window.addEventListener('beforeunload', flush);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
}

export const store = {
  get: () => state,
  set(updater: (s: AppState) => AppState) {
    state = updater(state);
    persist();
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => { listeners.delete(l); };
  },
  onChange(l: ChangeListener) {
    changeListeners.add(l);
    return () => changeListeners.delete(l);
  },
  emit: ((col, item) => changeListeners.forEach((l) => l(col, item))) as ChangeListener,
  reset() {
    state = initialState();
    if (typeof localStorage !== 'undefined') localStorage.removeItem(KEY);
    listeners.forEach((l) => l());
  },
};

const shallowEqual = (a: unknown, b: unknown) => {
  if (Object.is(a, b)) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((x, i) => Object.is(x, b[i]));
};

/** Subscribe to a slice of state. Results are memoised so derived arrays don't cause re-render loops. */
export function useAppState<T>(selector: (s: AppState) => T): T {
  const cache = useRef<{ state: AppState; value: T } | null>(null);
  const get = () => {
    const s = store.get();
    const c = cache.current;
    if (c && c.state === s) return c.value;
    const v = selector(s);
    const value = c && shallowEqual(c.value, v) ? c.value : v;
    cache.current = { state: s, value };
    return value;
  };
  return useSyncExternalStore(store.subscribe, get, get);
}

/* ---------- mutations ---------- */

type NewItem<C extends CollectionName> = Omit<ItemOf<C>, keyof Base> & Partial<Base>;

export function upsert<C extends CollectionName>(col: C, data: NewItem<C>): ItemOf<C> {
  const now = Date.now();
  const s = store.get();
  const list = s[col] as unknown as ItemOf<C>[];
  const existing = data.id ? list.find((x) => (x as Base).id === data.id) : undefined;
  const item = {
    ...(existing || {}),
    ...data,
    id: data.id || uid(),
    profileId: data.profileId || (existing as Base | undefined)?.profileId || s.activeProfileId || 'shared',
    createdAt: (existing as Base | undefined)?.createdAt || data.createdAt || now,
    updatedAt: now,
  } as ItemOf<C>;
  store.set((st) => {
    const arr = st[col] as unknown as ItemOf<C>[];
    const next = existing ? arr.map((x) => ((x as Base).id === item.id ? item : x)) : [...arr, item];
    return { ...st, [col]: next };
  });
  store.emit(col, item);
  return item;
}

/** Soft-delete so that the deletion can be synchronised to the cloud later. */
export function remove<C extends CollectionName>(col: C, id: string) {
  const s = store.get();
  const found = (s[col] as unknown as Base[]).find((x) => x.id === id);
  if (!found) return;
  upsert(col, { ...(found as unknown as NewItem<C>), deleted: true });
}

/** Merge records from the cloud (last-write-wins on updatedAt). Does not re-emit. */
export function mergeRemote<C extends CollectionName>(col: C, items: ItemOf<C>[]) {
  store.set((st) => {
    const map = new Map<string, ItemOf<C>>((st[col] as unknown as ItemOf<C>[]).map((x) => [(x as Base).id, x]));
    for (const it of items) {
      const cur = map.get((it as Base).id);
      if (!cur || (cur as Base).updatedAt < (it as Base).updatedAt) map.set((it as Base).id, it);
    }
    return { ...st, [col]: [...map.values()] };
  });
}

export function updateSettings(patch: Partial<Settings>) {
  store.set((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  store.emit('settings', patch);
}

export function saveProfile(p: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) {
  const now = Date.now();
  const existing = p.id ? store.get().profiles.find((x) => x.id === p.id) : undefined;
  const profile: Profile = { ...(existing || {}), ...p, id: p.id || uid('p_'), createdAt: existing?.createdAt || now, updatedAt: now } as Profile;
  store.set((s) => ({ ...s, profiles: existing ? s.profiles.map((x) => (x.id === profile.id ? profile : x)) : [...s.profiles, profile] }));
  store.emit('profiles', profile);
  return profile;
}

export function deleteProfile(id: string) {
  store.set((s) => ({ ...s, profiles: s.profiles.filter((p) => p.id !== id), activeProfileId: s.activeProfileId === id ? null : s.activeProfileId }));
  store.emit('profiles', { id, deleted: true });
}

export function setActiveProfile(id: string | null) {
  store.set((s) => {
    const p = s.profiles.find((x) => x.id === id);
    return { ...s, activeProfileId: id, settings: p ? { ...s.settings, language: p.language, ...(p.mode === 'elderly' ? { largeTargets: true } : {}) } : s.settings };
  });
}

/* ---------- selectors ---------- */

export const useActiveProfile = () => useAppState((s) => s.profiles.find((p) => p.id === s.activeProfileId) || null);
export const useSettings = () => useAppState((s) => s.settings);

/** Live (non-deleted) items of a collection for a profile (or all profiles when profileId === '*'). */
export function useItems<C extends CollectionName>(col: C, profileId?: string | null): ItemOf<C>[] {
  const list = useAppState((s) => s[col]) as unknown as ItemOf<C>[];
  const active = useAppState((s) => s.activeProfileId);
  const pid = profileId === undefined ? active : profileId;
  return useMemo(
    () => list.filter((x) => !(x as Base).deleted && (pid === '*' || (x as Base).profileId === pid || (x as Base).profileId === 'shared')),
    [list, pid],
  );
}

export const selectItems = <C extends CollectionName>(col: C, profileId: string | null) =>
  (store.get()[col] as unknown as ItemOf<C>[]).filter((x) => !(x as Base).deleted && ((x as Base).profileId === profileId || (x as Base).profileId === 'shared'));
