/* Speech input and text-to-speech.
 * In the Android app (Capacitor) these use the phone's native recogniser and TTS engine via
 * @capacitor-community/speech-recognition and @capacitor-community/text-to-speech;
 * in browsers they use the Web Speech API. */
import { Capacitor } from '@capacitor/core';
import { store } from '../store/store';
import { SpeechRecognition as NativeSR } from '@capacitor-community/speech-recognition';
import { TextToSpeech as NativeTTS } from '@capacitor-community/text-to-speech';

const isNative = () => typeof window !== 'undefined' && Capacitor.isNativePlatform();
type SR = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> & { length: number } }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};

const getSR = (): (new () => SR) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};

/** Native: the plugin is bundled, real availability is checked when listening starts. */
export const speechInputSupported = () => typeof window !== 'undefined' && (isNative() || !!getSR());
export const ttsSupported = () => typeof window !== 'undefined' && (isNative() || 'speechSynthesis' in window);

function listenNative(lang: string, onText: (t: string, final: boolean) => void, onEnd: (err?: string) => void) {
  let last = '';
  let ended = false;
  const handles: { remove: () => Promise<void> }[] = [];
  const finish = (err?: string) => {
    if (ended) return;
    ended = true;
    handles.forEach((h) => h.remove().catch(() => {}));
    if (last && !err) onText(last, true);
    onEnd(err);
  };
  (async () => {
    const { available } = await NativeSR.available();
    if (!available) return finish('unsupported');
    let perm = await NativeSR.checkPermissions();
    if (perm.speechRecognition !== 'granted') perm = await NativeSR.requestPermissions();
    if (perm.speechRecognition !== 'granted') return finish('not-allowed');
    if (ended) return;
    handles.push(await NativeSR.addListener('partialResults', (d) => {
      const txt = d.matches?.[0]?.trim();
      if (txt) { last = txt; onText(txt, false); }
    }));
    handles.push(await NativeSR.addListener('listeningState', (d) => {
      if (d.status === 'stopped') finish();
    }));
    if (ended) return;
    const res = await NativeSR.start({ language: lang, partialResults: true, popup: false, maxResults: 1 });
    const txt = res?.matches?.[0]?.trim();
    if (txt) last = txt;
  })().catch((e: unknown) => {
    const msg = String((e as Error)?.message || e);
    finish(/no match|no speech|didn't understand/i.test(msg) ? 'no-speech' : /permission/i.test(msg) ? 'not-allowed' : msg);
  });
  return () => {
    NativeSR.stop().catch(() => {});
    finish();
  };
}

/** The user can switch the microphone off for the whole app in Settings → Permissions. */
const micAllowed = () => store.get().settings.micEnabled !== false;

export function listen(lang: string, onText: (t: string, final: boolean) => void, onEnd: (err?: string) => void) {
  if (!micAllowed()) { onEnd('mic-off'); return () => {}; }
  if (isNative()) return listenNative(lang, onText, onEnd);
  const Ctor = getSR();
  if (!Ctor) {
    onEnd('unsupported');
    return () => {};
  }
  const rec = new Ctor();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  let finalText = '';
  rec.onresult = (e) => {
    let interim = '';
    finalText = '';
    for (let i = 0; i < e.results.length; i++) {
      const r = e.results[i] as ArrayLike<{ transcript: string }> & { isFinal?: boolean };
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    onText((finalText || interim).trim(), !!finalText);
  };
  rec.onerror = (e) => onEnd(e.error);
  rec.onend = () => onEnd();
  try {
    rec.start();
  } catch {
    onEnd('start-failed');
  }
  return () => rec.stop();
}

const clean = (text: string) => text.replace(/[*_#`]/g, '');

export function speak(text: string, lang: string, rate = 0.95) {
  if (!ttsSupported()) return false;
  if (isNative()) {
    // Flush queue strategy (the default) replaces anything already being spoken.
    // If the phone's TTS engine lacks this language the call fails; we stay silent rather than misread it.
    NativeTTS.speak({ text: clean(text), lang, rate }).catch(() => {});
    return true;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean(text));
  u.lang = lang;
  u.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang === lang) || voices.find((x) => x.lang.startsWith(lang.split('-')[0]));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
  return true;
}
export function stopSpeaking() {
  if (isNative()) { NativeTTS.stop().catch(() => {}); return; }
  if (ttsSupported()) window.speechSynthesis.cancel();
}
