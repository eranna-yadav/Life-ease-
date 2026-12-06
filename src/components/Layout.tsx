import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  House, ListChecks, Bell, CalendarDays, Search, Smile, BookOpen, Trophy, Lightbulb, UtensilsCrossed, Users, NotebookPen, Settings,
  Network, Bot, ShieldCheck, UserRound, Gamepad2, GraduationCap, Menu, Cloud, CloudOff, WifiOff, Phone, Mic,
  AlarmClock,
} from 'lucide-react';
import { useT, LANGUAGES, type TKey } from '../i18n';
import { useActiveProfile, useSettings, updateSettings } from '../store/store';
import type { Mode } from '../store/types';
import { SOSButton } from './SOS';
import { Modal } from './ui';
import { cx } from '../lib/util';
import { useAuth } from '../lib/auth';
import { getSyncStatus, onSyncStatus, type SyncStatus } from '../lib/sync';
import { listen, speechInputSupported } from '../lib/voice';
import { routeForSpeech } from '../lib/offlineEase';
import { speechLang } from '../i18n';
import { toast } from './Toast';
import { BackButton, HomeButton } from './BackButton';

type Item = { to: string; key: TKey; icon: typeof House };
const ALL: Record<string, Item> = {
  home: { to: '/dashboard', key: 'nav_home', icon: House },
  routines: { to: '/routines', key: 'nav_routines', icon: ListChecks },
  homework: { to: '/homework', key: 'nav_homework', icon: GraduationCap },
  games: { to: '/games', key: 'nav_games', icon: Gamepad2 },
  reminders: { to: '/reminders', key: 'nav_reminders', icon: Bell },
  alarms: { to: '/alarms', key: 'nav_alarms', icon: AlarmClock },
  calendar: { to: '/calendar', key: 'nav_calendar', icon: CalendarDays },
  belongings: { to: '/belongings', key: 'nav_belongings', icon: Search },
  mood: { to: '/mood', key: 'nav_mood', icon: Smile },
  guides: { to: '/guides', key: 'nav_guides', icon: BookOpen },
  journey: { to: '/journey', key: 'nav_journey', icon: Trophy },
  smarthome: { to: '/smart-home', key: 'nav_smarthome', icon: Lightbulb },
  food: { to: '/food', key: 'nav_food', icon: UtensilsCrossed },
  family: { to: '/family', key: 'nav_family', icon: Users },
  contacts: { to: '/contacts', key: 'nav_contacts', icon: Phone },
  notes: { to: '/notes', key: 'nav_notes', icon: NotebookPen },
  ai: { to: '/ease', key: 'nav_ai', icon: Bot },
  safety: { to: '/safety', key: 'nav_safety', icon: ShieldCheck },
  profile: { to: '/profile', key: 'nav_profile', icon: UserRound },
  settings: { to: '/settings', key: 'nav_settings', icon: Settings },
  system: { to: '/how-it-works', key: 'nav_system', icon: Network },
};
const ORDER: Record<Mode, string[]> = {
  kids: ['home', 'routines', 'ai', 'mood', 'homework', 'games', 'guides', 'journey', 'food', 'reminders', 'alarms', 'belongings', 'calendar', 'contacts', 'safety', 'notes', 'family', 'profile', 'settings', 'system'],
  elderly: ['home', 'reminders', 'alarms', 'ai', 'belongings', 'contacts', 'food', 'calendar', 'mood', 'routines', 'guides', 'smarthome', 'journey', 'notes', 'safety', 'family', 'profile', 'settings', 'system'],
  caregiver: ['home', 'family', 'reminders', 'alarms', 'ai', 'calendar', 'routines', 'contacts', 'food', 'safety', 'mood', 'notes', 'smarthome', 'journey', 'belongings', 'guides', 'profile', 'settings', 'system'],
};
const BOTTOM: Record<Mode, string[]> = { kids: ['home', 'routines', 'ai', 'mood'], elderly: ['home', 'reminders', 'ai', 'belongings'], caregiver: ['home', 'family', 'reminders', 'ai'] };

function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false);
    window.addEventListener('online', a); window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return on;
}

function SyncPill() {
  const { t } = useT();
  const { user, configured } = useAuth();
  const [st, setSt] = useState<SyncStatus>(getSyncStatus());
  useEffect(() => onSyncStatus(setSt), []);
  const online = useOnline();
  const cloud = configured && user && st !== 'local';
  return (
    <Link to="/settings#cloud" className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/70 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-ink-700 dark:text-slate-200 border border-teal-100 dark:border-slate-700" title={cloud ? t('sync_cloud') : t('sync_local')}>
      {cloud ? (online ? <Cloud size={14} /> : <CloudOff size={14} />) : <CloudOff size={14} />}
      {cloud ? (online ? t('sync_cloud') : t('sync_pending')) : t('sync_local')}
    </Link>
  );
}

function VoiceNav() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const [on, setOn] = useState(false);
  return (
    <button
      aria-label={t('settings_voiceNav')}
      title={t('voice_navHint')}
      aria-pressed={on}
      onClick={() => {
        if (!speechInputSupported()) return toast.info(t('voice_unsupported'));
        setOn(true);
        toast.info(t('voice_navHint'));
        listen(speechLang(lang), (txt, final) => {
          if (!final) return;
          const r = routeForSpeech(txt);
          if (r) nav(r); else toast.info(`“${txt}”`);
        }, (err) => {
          setOn(false);
          if (err === 'unsupported') toast.info(t('voice_unsupported'));
          else if (err === 'not-allowed') toast.error('Microphone permission was denied.');
        });
      }}
      className={cx('grid h-11 w-11 place-items-center rounded-full border-2 focus-visible:ring-4 focus-visible:ring-teal-300', on ? 'bg-red-500 text-white border-red-500' : 'bg-white text-teal-700 border-teal-200 dark:bg-slate-800 dark:text-teal-200 dark:border-slate-600')}
    >
      <Mic size={20} />
    </button>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useT();
  const profile = useActiveProfile();
  const settings = useSettings();
  const online = useOnline();
  const [more, setMore] = useState(false);
  const loc = useLocation();
  const mode: Mode = profile?.mode || 'caregiver';
  const items = ORDER[mode].map((k) => ALL[k]);
  useEffect(() => { setMore(false); }, [loc.pathname]);

  return (
    <div className={cx('min-h-screen', `mode-${mode}`)}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] focus:bg-white focus:p-3 focus:rounded-xl">Skip to content</a>
      {/* Sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-teal-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/90 backdrop-blur p-4 overflow-y-auto">
        <Link to="/" className="flex items-center gap-2 px-2 mb-6">
          <img src="/icon.svg" alt="" className="h-10 w-10" />
          <span>
            <span className="block font-display text-xl font-extrabold text-teal-800 dark:text-teal-200 leading-none">LIFE-EASE</span>
            <span className="block text-[11px] text-ink-500 dark:text-slate-400">{t('tagline')}</span>
          </span>
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} className={({ isActive }) => cx('flex items-center gap-3 rounded-2xl px-3 py-2.5 font-bold transition', isActive ? 'bg-teal-600 text-white shadow-soft' : 'text-ink-700 hover:bg-teal-50 dark:text-slate-200 dark:hover:bg-slate-800')}>
              <i.icon size={20} aria-hidden /> {t(i.key)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center gap-1.5 sm:gap-3 px-2 sm:px-6 py-3 bg-cream-100/85 dark:bg-slate-950/85 backdrop-blur border-b border-teal-100/60 dark:border-slate-800">
          <Link to="/" className="hidden sm:flex lg:hidden items-center gap-2" aria-label="LIFE-EASE home">
            <img src="/icon.svg" alt="" className="h-9 w-9" />
          </Link>
          <BackButton />
          <HomeButton className="hidden min-[360px]:flex" />
          <div className="flex-1" />
          <SyncPill />
          <label className="sr-only" htmlFor="lang">{t('settings_language')}</label>
          <select id="lang" value={settings.language} onChange={(e) => updateSettings({ language: e.target.value as typeof settings.language })} className="rounded-full border-2 border-teal-200 bg-white dark:bg-slate-800 dark:border-slate-600 dark:text-white px-1.5 sm:px-3 py-2 text-sm sm:text-base font-bold min-h-[44px] max-w-[6rem] sm:max-w-none">
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
          </select>
          {settings.voiceNavigation && settings.micEnabled && <VoiceNav />}
          {profile && (
            <NavLink
              to="/profile"
              aria-label={`${t('nav_profile')}: ${profile.name}`}
              title={`${t('nav_profile')}: ${profile.name}`}
              className={({ isActive }) => cx('flex shrink-0 flex-col sm:flex-row items-center justify-center sm:gap-2 rounded-2xl sm:rounded-full border-2 px-1.5 sm:pl-1 sm:pr-3 py-0.5 sm:py-1 min-h-[44px] min-w-[46px] focus-visible:ring-4 focus-visible:ring-teal-300', isActive ? 'bg-teal-600 border-teal-600 text-white' : 'bg-white dark:bg-slate-800 border-teal-200 dark:border-slate-600 text-teal-800 dark:text-teal-100')}
            >
              <span className="text-xl sm:text-2xl leading-none" aria-hidden>{profile.avatar}</span>
              <span className="text-[10px] sm:text-sm font-extrabold leading-tight">{t('nav_profile')}</span>
            </NavLink>
          )}
          <SOSButton compact className="shrink-0" />
        </header>
        {!online && (
          <div role="status" className="flex items-center gap-2 bg-amber-100 text-amber-900 px-4 py-2 text-sm font-semibold dark:bg-amber-900/50 dark:text-amber-100">
            <WifiOff size={16} aria-hidden /> {t('offline_banner')}
          </div>
        )}
        <main id="main" className="mx-auto max-w-6xl px-4 sm:px-6 py-6 pb-28 lg:pb-10">{children}</main>
      </div>

      {/* Bottom nav (mobile) */}
      <nav aria-label="Quick" className="lg:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t border-teal-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        {BOTTOM[mode].map((k) => {
          const i = ALL[k];
          return (
            <NavLink key={i.to} to={i.to} className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold min-h-[60px] justify-center', isActive ? 'text-teal-700 dark:text-teal-300' : 'text-ink-500 dark:text-slate-400')}>
              <i.icon size={24} aria-hidden /> <span className="truncate max-w-[4.5rem]">{t(i.key)}</span>
            </NavLink>
          );
        })}
        <button onClick={() => setMore(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold text-ink-500 dark:text-slate-400 min-h-[60px] justify-center">
          <Menu size={24} aria-hidden /> {t('nav_more')}
        </button>
      </nav>
      <Modal open={more} onClose={() => setMore(false)} title={t('nav_more')}>
        <div className="grid grid-cols-3 gap-3">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} className="flex flex-col items-center gap-1 rounded-2xl bg-white dark:bg-slate-800 border border-teal-100 dark:border-slate-700 p-3 text-center text-xs font-bold min-h-[84px] justify-center">
              <i.icon size={26} className="text-teal-600" aria-hidden /> {t(i.key)}
            </NavLink>
          ))}
        </div>
      </Modal>
    </div>
  );
}
