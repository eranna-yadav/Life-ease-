import type { ReminderKind, ReminderSound } from '../store/types';

/** Sounds made for LIFE-EASE. The same files are in public/sounds (web) and android res/raw (phone notifications). */
export const SOUNDS: { id: ReminderSound; emoji: string; key: 'sound_chime' | 'sound_marimba' | 'sound_sunrise' | 'sound_bells'; file: string; seconds: number }[] = [
  { id: 'chime', emoji: '🔔', key: 'sound_chime', file: 'le_chime.ogg', seconds: 10 },
  { id: 'marimba', emoji: '🎵', key: 'sound_marimba', file: 'le_marimba.ogg', seconds: 10 },
  { id: 'sunrise', emoji: '🌅', key: 'sound_sunrise', file: 'le_sunrise.ogg', seconds: 30 },
  { id: 'bells', emoji: '⏰', key: 'sound_bells', file: 'le_bells.ogg', seconds: 30 },
];

export const defaultSound = (kind: ReminderKind): ReminderSound => (kind === 'wake' ? 'sunrise' : kind === 'medicine' ? 'marimba' : 'chime');
export const soundOf = (r: { kind: ReminderKind; sound?: ReminderSound }) => r.sound || defaultSound(r.kind);
export const soundFile = (id: ReminderSound) => (SOUNDS.find((s) => s.id === id) || SOUNDS[0]).file;

let current: HTMLAudioElement | null = null;
let ramp: ReturnType<typeof setInterval> | null = null;

/** Plays a sound. `loop` keeps ringing (wake-up alarm); `gentle` starts quiet and gets louder. Returns false if the browser blocked it. */
export async function playSound(id: ReminderSound, opts: { loop?: boolean; gentle?: boolean } = {}): Promise<boolean> {
  stopSound();
  try {
    const a = new Audio(`${import.meta.env.BASE_URL}sounds/${soundFile(id)}`);
    a.loop = !!opts.loop;
    a.volume = opts.gentle ? 0.25 : 1;
    current = a;
    await a.play();
    if (opts.gentle) ramp = setInterval(() => { if (a.volume < 1) a.volume = Math.min(1, a.volume + 0.05); else if (ramp) clearInterval(ramp); }, 1500);
    return true;
  } catch {
    return false;
  }
}

export function stopSound() {
  if (ramp) { clearInterval(ramp); ramp = null; }
  if (current) { current.pause(); current.currentTime = 0; current = null; }
}
