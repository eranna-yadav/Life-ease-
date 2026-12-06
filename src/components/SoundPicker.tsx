import { useEffect, useState } from 'react';
import { Play, Square } from 'lucide-react';
import type { ReminderSound } from '../store/types';
import { useT } from '../i18n';
import { SOUNDS, playSound, stopSound } from '../lib/sounds';
import { cx } from '../lib/util';

/** Pick a ringing sound, with a play/stop button to listen first. */
export function SoundPicker({ value, onChange, label }: { value: ReminderSound; onChange: (v: ReminderSound) => void; label?: string }) {
  const { t } = useT();
  const [playing, setPlaying] = useState<ReminderSound | null>(null);
  useEffect(() => () => stopSound(), []);
  useEffect(() => {
    if (!playing) return;
    const s = SOUNDS.find((x) => x.id === playing)!;
    const id = setTimeout(() => setPlaying(null), s.seconds * 1000);
    return () => clearTimeout(id);
  }, [playing]);
  const toggle = async (id: ReminderSound) => {
    if (playing === id) { stopSound(); setPlaying(null); return; }
    setPlaying((await playSound(id)) ? id : null);
  };
  return (
    <fieldset>
      <legend className="font-bold mb-2">🎵 {label || t('reminder_sound')}</legend>
      <div className="grid grid-cols-1 gap-2">
        {SOUNDS.map((s) => (
          <div key={s.id} className={cx('flex items-center gap-2 rounded-2xl border-2 p-2', value === s.id ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/40' : 'border-teal-100 dark:border-slate-600')}>
            <button type="button" aria-pressed={value === s.id} onClick={() => onChange(s.id)} className="flex-1 flex items-center gap-2 text-left font-bold min-h-[44px] px-1">
              <span className="text-2xl" aria-hidden>{s.emoji}</span>
              <span>{t(s.key)}</span>
              {value === s.id && <span className="ml-auto text-teal-700 dark:text-teal-300" aria-hidden>✓</span>}
            </button>
            <button type="button" onClick={() => void toggle(s.id)} aria-label={`${playing === s.id ? t('alarm_stopPlay') : t('alarm_play')}: ${t(s.key)}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teal-600 text-white focus-visible:ring-4 focus-visible:ring-teal-300">
              {playing === s.id ? <Square size={18} /> : <Play size={18} />}
            </button>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
