import en, { type TKey } from './en';
import kn from './kn';
import hi from './hi';
import type { Lang } from '../store/types';
import { useSettings } from '../store/store';
import { useCallback } from 'react';

/** To add a language: create a dictionary file, then register it here. */
export const LANGUAGES: { code: Lang; label: string; native: string; speech: string }[] = [
  { code: 'en', label: 'English', native: 'English', speech: 'en-IN' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', speech: 'kn-IN' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', speech: 'hi-IN' },
];
const dicts: Record<Lang, Partial<typeof en>> = { en, kn, hi };

export const speechLang = (l: Lang) => LANGUAGES.find((x) => x.code === l)?.speech || 'en-IN';

export function translate(lang: Lang, key: TKey, vars?: Record<string, string | number>) {
  let s = (dicts[lang]?.[key] ?? en[key] ?? key) as string;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

/** Pick a localised string from an inline {en, kn, hi} object (for content data). */
export type L10n = { en: string; kn?: string; hi?: string };
export const pick = (o: L10n | string, lang: Lang) => (typeof o === 'string' ? o : o[lang] || o.en);

export function useT() {
  const { language } = useSettings();
  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(language, key, vars), [language]);
  return { t, lang: language, p: (o: L10n | string) => pick(o, language) };
}
export type { TKey };
