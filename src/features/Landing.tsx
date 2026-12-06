import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sparkles, ShieldCheck, Languages, WifiOff, HeartHandshake, Network, Trash2 } from 'lucide-react';
import { useT, LANGUAGES } from '../i18n';
import { useAppState, setActiveProfile, updateSettings, useSettings, deleteProfile } from '../store/store';
import { loadDemoFamily, removeDemoFamily, isDemoProfile } from '../store/seed';
import { Button, Modal, ConfirmDialog } from '../components/ui';
import { ProfileForm } from './ProfileForm';
import type { Mode, Profile } from '../store/types';
import { toast } from '../components/Toast';
import { SOSButton } from '../components/SOS';
import { cx } from '../lib/util';

const MODES: { mode: Mode; emoji: string; key: 'nav_kids' | 'nav_elderly' | 'nav_family'; desc: 'landing_kidsDesc' | 'landing_elderlyDesc' | 'landing_familyDesc'; cls: string }[] = [
  { mode: 'kids', emoji: '🧒', key: 'nav_kids', desc: 'landing_kidsDesc', cls: 'from-yellow-200 via-orange-100 to-pink-200' },
  { mode: 'elderly', emoji: '👵', key: 'nav_elderly', desc: 'landing_elderlyDesc', cls: 'from-mint-200 via-teal-100 to-sky-200' },
  { mode: 'caregiver', emoji: '🤝', key: 'nav_family', desc: 'landing_familyDesc', cls: 'from-sky-200 via-sky-100 to-mint-100' },
];

export default function Landing() {
  const { t } = useT();
  const nav = useNavigate();
  const profiles = useAppState((s) => s.profiles);
  const settings = useSettings();
  const [creating, setCreating] = useState<Mode | null>(null);
  const [toDelete, setToDelete] = useState<Profile | null>(null);
  const [removeDemo, setRemoveDemo] = useState(false);
  const demoProfiles = profiles.filter((p) => isDemoProfile(p.id));
  const ownProfiles = profiles.filter((p) => !isDemoProfile(p.id));

  const enter = (p: Profile) => { setActiveProfile(p.id); nav('/dashboard'); };
  const pickMode = (m: Mode) => {
    const existing = profiles.find((p) => p.mode === m && !isDemoProfile(p.id));
    if (existing) enter(existing); else setCreating(m);
  };

  return (
    <div className="min-h-screen">
      <header className="mx-auto max-w-6xl flex items-center gap-3 px-4 sm:px-6 py-4">
        <img src="/icon.svg" alt="" className="h-11 w-11" />
        <div className="flex-1">
          <p className="font-display text-2xl font-extrabold text-teal-800 dark:text-teal-200 leading-none">LIFE-EASE</p>
          <p className="text-xs text-ink-500 dark:text-slate-400">{t('tagline')}</p>
        </div>
        <label htmlFor="lang-l" className="sr-only">{t('settings_language')}</label>
        <select id="lang-l" value={settings.language} onChange={(e) => updateSettings({ language: e.target.value as typeof settings.language })} className="rounded-full border-2 border-teal-200 bg-white dark:bg-slate-800 dark:text-white px-3 py-2 font-bold min-h-[44px]">
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
        </select>
        <SOSButton compact />
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pb-16">
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center py-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 text-teal-800 px-3 py-1 text-sm font-bold dark:bg-teal-900/40 dark:text-teal-100"><Sparkles size={16} /> The Smart Independent Living Assistant</span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold mt-4 leading-tight text-ink-900 dark:text-white">{t('landing_heroTitle')}</h1>
            <p className="mt-4 text-lg text-ink-700 dark:text-slate-300">{t('landing_heroBody')}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => { const { aarav } = loadDemoFamily(); toast.success('Demo family loaded: Priya, Aarav & Lakshmi Ajji'); enter(aarav); }}>✨ {t('landing_tryDemo')}</Button>
              <Button size="lg" variant="secondary" onClick={() => setCreating('kids')}>{t('landing_createProfile')}</Button>
            </div>
            <ul className="mt-6 grid grid-cols-2 gap-3 text-sm font-semibold text-ink-700 dark:text-slate-300">
              <li className="flex items-center gap-2"><ShieldCheck className="text-teal-600" size={18} /> Consent-based sharing</li>
              <li className="flex items-center gap-2"><Languages className="text-teal-600" size={18} /> English · ಕನ್ನಡ · हिन्दी</li>
              <li className="flex items-center gap-2"><WifiOff className="text-teal-600" size={18} /> Works offline</li>
              <li className="flex items-center gap-2"><HeartHandshake className="text-teal-600" size={18} /> Human help first</li>
            </ul>
          </div>
          <HeroArt />
        </section>

        {ownProfiles.length > 0 && (
          <section className="mb-10" aria-labelledby="yp">
            <h2 id="yp" className="font-display text-2xl font-extrabold mb-4">{t('landing_yourProfiles')}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {ownProfiles.map((p) => <ProfileTile key={p.id} p={p} onOpen={() => enter(p)} onDelete={() => setToDelete(p)} />)}
              <button onClick={() => setCreating('kids')} className="rounded-3xl border-2 border-dashed border-teal-300 p-5 text-center font-bold text-teal-700 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-slate-800 min-h-[150px]">+ {t('profile_new')}</button>
            </div>
          </section>
        )}

        {demoProfiles.length > 0 && (
          <section className="mb-10 rounded-4xl border-2 border-dashed border-amber-300 bg-amber-50/60 dark:bg-amber-900/10 p-4 sm:p-5" aria-labelledby="demo-fam">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
              <h2 id="demo-fam" className="font-display text-2xl font-extrabold">✨ Demo family</h2>
              <Button variant="secondary" onClick={() => setRemoveDemo(true)}><Trash2 size={18} aria-hidden /> Remove demo family</Button>
            </div>
            <p className="text-sm text-ink-500 dark:text-slate-400 mb-4">Sample profiles for trying the app. They are kept separate from your own profiles.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {demoProfiles.map((p) => <ProfileTile key={p.id} p={p} onOpen={() => enter(p)} onDelete={() => setToDelete(p)} />)}
            </div>
          </section>
        )}

        <section aria-labelledby="who">
          <h2 id="who" className="font-display text-2xl font-extrabold mb-4">{t('landing_choose')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {MODES.map((m) => (
              <button key={m.mode} onClick={() => pickMode(m.mode)} className={cx('text-left rounded-4xl p-6 bg-gradient-to-br shadow-soft hover:-translate-y-1 transition focus-visible:ring-4 focus-visible:ring-teal-300 text-ink-900', m.cls)}>
                <span className="block text-6xl mb-3 animate-floaty" aria-hidden>{m.emoji}</span>
                <span className="block font-display text-2xl font-extrabold">{t(m.key)}</span>
                <span className="block mt-1 text-ink-700">{t(m.desc)}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-10 grid md:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-white/80 dark:bg-slate-800 p-6 border border-teal-100 dark:border-slate-700">
            <h3 className="font-display text-xl font-extrabold mb-2">🔒 Safety & privacy promise</h3>
            <p className="text-ink-700 dark:text-slate-300">{t('landing_safetyNote')}</p>
            <ul className="list-disc ml-5 mt-2 text-sm text-ink-700 dark:text-slate-300 space-y-1">
              <li>No secret monitoring — every share is chosen and can be revoked.</li>
              <li>EASE never diagnoses or prescribes, and never claims to have contacted anyone unless it actually did.</li>
              <li>Data stays on this device until you choose to sign in and sync.</li>
            </ul>
          </div>
          <Link to="/how-it-works" className="rounded-3xl bg-teal-700 text-white p-6 hover:bg-teal-800 transition block">
            <Network size={32} aria-hidden />
            <h3 className="font-display text-xl font-extrabold mt-2">{t('nav_system')}</h3>
            <p className="opacity-90">User → LIFE-EASE Interface → Firebase Backend → OpenAI API / Notification Services → User Response. See the architecture, data model and demo journey.</p>
          </Link>
        </section>
      </main>

      <Modal open={!!creating} onClose={() => setCreating(null)} title={t('profile_new')}>
        {creating && <ProfileForm initialMode={creating} onDone={(p) => { setCreating(null); enter(p); }} />}
      </Modal>
      <ConfirmDialog open={removeDemo} danger title="Remove the demo family?" body="This removes the demo profiles and all of their sample data from this device. Your own profiles are not affected. You can load the demo again any time with “Try the demo family”." confirmLabel="Remove demo family" onCancel={() => setRemoveDemo(false)} onConfirm={() => { removeDemoFamily(); setRemoveDemo(false); toast.success('Demo family removed'); }} />
      <ConfirmDialog open={!!toDelete} danger title={`${t('delete')} ${toDelete?.name}?`} body="The profile is removed from this device. Its saved records stay until you erase all data in Settings." confirmLabel={t('delete')} onCancel={() => setToDelete(null)} onConfirm={() => { deleteProfile(toDelete!.id); setToDelete(null); }} />
    </div>
  );
}

function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-md aspect-square" aria-hidden>
      <div className="absolute inset-6 rounded-[3rem] bg-gradient-to-br from-mint-300 via-teal-300 to-sky-300 rotate-6 opacity-70" />
      <div className="absolute inset-6 rounded-[3rem] bg-gradient-to-br from-cream-50 to-white dark:from-slate-800 dark:to-slate-700 shadow-2xl p-6 flex flex-col gap-3">
        <div className="flex items-center gap-3 rounded-2xl bg-mint-100 dark:bg-teal-900/50 p-3"><span className="text-3xl">🌅</span><div><p className="font-extrabold">Morning routine</p><div className="h-2 w-40 rounded-full bg-white/80"><div className="h-2 w-28 rounded-full bg-teal-500" /></div></div></div>
        <div className="flex items-center gap-3 rounded-2xl bg-sky-100 dark:bg-sky-900/40 p-3"><span className="text-3xl">💊</span><p className="font-extrabold">8:30 · BP tablet ✓</p></div>
        <div className="flex items-center gap-3 rounded-2xl bg-cream-200 dark:bg-slate-600 p-3"><span className="text-3xl">👓</span><p className="font-extrabold">Glasses → bedside drawer</p></div>
        <div className="mt-auto flex items-end gap-2"><div className="rounded-2xl rounded-bl-sm bg-teal-600 text-white px-4 py-2 font-bold">Hi! I’m EASE 👋</div></div>
      </div>
      <span className="absolute -top-2 right-6 text-6xl animate-floaty">⭐</span>
      <span className="absolute bottom-2 -left-2 text-5xl animate-floaty" style={{ animationDelay: '1s' }}>🏠</span>
    </div>
  );
}

function ProfileTile({ p, onOpen, onDelete }: { p: Profile; onOpen: () => void; onDelete: () => void }) {
  const { t } = useT();
  return (
    <div className="relative group">
      <button onClick={onOpen} className="w-full rounded-3xl bg-white dark:bg-slate-800 border-2 border-teal-100 dark:border-slate-700 p-5 text-center hover:border-teal-400 hover:-translate-y-0.5 transition shadow-soft focus-visible:ring-4 focus-visible:ring-teal-300">
        {isDemoProfile(p.id) && <span className="absolute top-2 left-2 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100 px-2 py-0.5 text-xs font-bold">Demo</span>}
        <span className="block text-5xl mb-2" aria-hidden>{p.avatar}</span>
        <span className="block font-extrabold text-lg">{p.name}</span>
        <span className="block text-sm text-ink-500 dark:text-slate-400">{t(p.mode === 'kids' ? 'nav_kids' : p.mode === 'elderly' ? 'nav_elderly' : 'nav_family')}</span>
      </button>
      <button onClick={onDelete} aria-label={`${t('delete')} ${p.name}`} className="absolute top-2 right-2 rounded-full p-2 text-ink-500 opacity-60 hover:opacity-100 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
    </div>
  );
}
