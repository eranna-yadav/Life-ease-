import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Square } from 'lucide-react';
import { listen, speak, speechInputSupported, stopSpeaking, ttsSupported } from '../lib/voice';
import { speechLang, useT } from '../i18n';
import { cx } from '../lib/util';
import { toast } from './Toast';

export function SpeakButton({ text, className, size = 20, label }: { text: string; className?: string; size?: number; label?: string }) {
  const { t, lang } = useT();
  const [on, setOn] = useState(false);
  if (!ttsSupported()) return null;
  return (
    <button
      type="button"
      aria-label={label || `${t('listen')}: ${text.slice(0, 60)}`}
      onClick={(e) => {
        e.stopPropagation();
        if (on) { stopSpeaking(); setOn(false); return; }
        speak(text, speechLang(lang));
        setOn(true);
        setTimeout(() => setOn(false), Math.min(15000, 1500 + text.length * 70));
      }}
      className={cx('inline-grid place-items-center rounded-full p-2 text-teal-700 hover:bg-teal-50 dark:text-teal-200 dark:hover:bg-slate-700 focus-visible:ring-4 focus-visible:ring-teal-300 min-h-[40px] min-w-[40px]', className)}
    >
      {on ? <Square size={size} /> : <Volume2 size={size} />}
    </button>
  );
}

/** Microphone button: speech-to-text in the current language (where the browser supports it). */
export function MicButton({ onText, onFinal, className, big }: { onText?: (t: string) => void; onFinal: (t: string) => void; className?: string; big?: boolean }) {
  const { t, lang } = useT();
  const [active, setActive] = useState(false);
  const stopRef = useRef<() => void>(() => {});
  const last = useRef('');
  useEffect(() => () => stopRef.current(), []);
  const start = () => {
    if (!speechInputSupported()) { toast.info(t('voice_unsupported')); return; }
    if (active) { stopRef.current(); return; }
    last.current = '';
    setActive(true);
    stopRef.current = listen(speechLang(lang), (txt, final) => {
      last.current = txt;
      onText?.(txt);
      if (final) onFinal(txt);
    }, (err) => {
      setActive(false);
      if (err === 'mic-off') toast.info(t('perm_micOff'));
      else if (err === 'unsupported') toast.info(t('voice_unsupported'));
      else if (err && err !== 'no-speech' && err !== 'aborted') toast.error(err === 'not-allowed' ? 'Microphone permission was denied.' : `Voice input error: ${err}`);
    });
  };
  return (
    <button
      type="button"
      onClick={start}
      aria-pressed={active}
      aria-label={active ? t('voice_listening') : t('speak')}
      className={cx(
        'relative inline-grid place-items-center rounded-full transition focus-visible:ring-4 focus-visible:ring-teal-300',
        big ? 'h-20 w-20' : 'h-12 w-12',
        active ? 'bg-red-500 text-white animate-pulseRing' : 'bg-teal-600 text-white hover:bg-teal-700',
        className,
      )}
    >
      {active ? <MicOff size={big ? 36 : 22} /> : <Mic size={big ? 36 : 22} />}
    </button>
  );
}
