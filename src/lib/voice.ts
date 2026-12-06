/* Web Speech API wrappers: speech input (where supported) and text-to-speech. */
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

export const speechInputSupported = () => typeof window !== 'undefined' && !!getSR();
export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function listen(lang: string, onText: (t: string, final: boolean) => void, onEnd: (err?: string) => void) {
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

export function speak(text: string, lang: string, rate = 0.95) {
  if (!ttsSupported()) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[*_#`]/g, ''));
  u.lang = lang;
  u.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang === lang) || voices.find((x) => x.lang.startsWith(lang.split('-')[0]));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
  return true;
}
export const stopSpeaking = () => ttsSupported() && window.speechSynthesis.cancel();
