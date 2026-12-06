import { useEffect, useState } from 'react';
import { useActiveProfile, useSettings } from '../store/store';
import { useT } from '../i18n';

const SHOW_MS = 2400;
const FADE_MS = 400;
// Shown once each time the app is opened (not on every page change).
let shownThisLaunch = false;

/** Welcome screen shown for a moment when the app opens. Tap anywhere to skip. */
export function Splash() {
  const { t } = useT();
  const p = useActiveProfile();
  const reduce = useSettings().reducedMotion;
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>(shownThisLaunch ? 'gone' : 'show');

  useEffect(() => {
    if (phase === 'gone') return;
    shownThisLaunch = true;
    if (phase === 'show') {
      const id = setTimeout(() => setPhase('fade'), reduce ? 1200 : SHOW_MS);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setPhase('gone'), reduce ? 0 : FADE_MS);
    return () => clearTimeout(id);
  }, [phase, reduce]);

  if (phase === 'gone') return null;
  const h = new Date().getHours();
  const greet = t(h < 12 ? 'greet_morning' : h < 17 ? 'greet_afternoon' : 'greet_evening');
  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => setPhase('fade')}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-500 text-white px-6 text-center cursor-pointer select-none transition-opacity duration-[400ms] ${phase === 'fade' ? 'opacity-0' : 'opacity-100'}`}
    >
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-28 w-28 rounded-[2rem] shadow-2xl ring-4 ring-white/40 animate-splashIcon" />
      <h1 className="font-display text-5xl font-extrabold tracking-wide animate-splashUp">{t('appName')}</h1>
      <p className="text-xl font-semibold text-teal-50 animate-splashUp [animation-delay:150ms]">{t('tagline')}</p>
      <p className="mt-6 text-2xl font-bold animate-splashUp [animation-delay:300ms]">
        {greet}{p ? `, ${p.name}` : ''} <span aria-hidden>{p ? p.avatar : '👋'}</span>
      </p>
      <div className="mt-6 flex gap-2" aria-hidden>
        {[0, 1, 2].map((i) => <span key={i} className="h-3 w-3 rounded-full bg-white/80 animate-splashDot" style={{ animationDelay: `${i * 160}ms` }} />)}
      </div>
    </div>
  );
}
