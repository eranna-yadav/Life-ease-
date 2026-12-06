/* EASE AI client. Cloud answers come from the `easeChat` Cloud Function, which
 * holds the OpenAI key server-side. The browser never sees the API key. */
import { httpsCallable } from 'firebase/functions';
import { functions, firebaseConfigured } from './firebase';
import { currentUser } from './auth';
import { buildAiContext } from './easeContext';
import { offlineEase, type EaseReply } from './offlineEase';
import type { Lang, Profile } from '../store/types';
import { store } from '../store/store';

export interface ChatMsg { role: 'user' | 'assistant'; content: string }
export type EaseSource = 'cloud' | 'offline';

export function cloudAvailable() {
  return firebaseConfigured && !!functions && !!currentUser() && navigator.onLine && store.get().settings.aiCloudEnabled;
}

export async function askEase(history: ChatMsg[], text: string, profile: Profile, lang: Lang): Promise<EaseReply & { source: EaseSource; note?: string }> {
  // Safety-critical and personal-data intents are always answered on-device first.
  const local = offlineEase(text, profile, lang);
  // (Belongings/medicine answers come only from saved data, never from the model's imagination.)
  if (local.safety || local.intent === 'belongings' || local.intent === 'medicine' || !cloudAvailable()) {
    return { ...local, source: 'offline' };
  }
  try {
    const fn = httpsCallable<unknown, { reply: string; lang: Lang; safety?: boolean }>(functions!, 'easeChat', { timeout: 30000 });
    const res = await fn({
      messages: [...history.slice(-10), { role: 'user', content: text }],
      language: local.lang || lang,
      context: buildAiContext(profile, text),
    });
    return { text: res.data.reply, lang: res.data.lang, safety: res.data.safety, actions: local.intent !== 'fallback' ? local.actions : undefined, source: 'cloud' };
  } catch (e) {
    return { ...local, source: 'offline', note: `Cloud AI unavailable (${(e as Error).message}). Answered by Offline EASE.` };
  }
}
