import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Accessibility, Languages, Cloud, Lock, Siren, LogOut, Download, Trash2 } from 'lucide-react';
import { useSettings, updateSettings, store, useActiveProfile, saveProfile } from '../../store/store';
import { useT, LANGUAGES } from '../../i18n';
import { Button, Card, Field, Input, Notice, PageHeader, Toggle, ConfirmDialog, inputCls } from '../../components/ui';
import { useAuth, signIn, signUp, signInGoogle, signOut } from '../../lib/auth';
import { firebaseConfigured, vapidKey } from '../../lib/firebase';
import { getSyncStatus, onSyncStatus } from '../../lib/sync';
import { speechInputSupported, ttsSupported } from '../../lib/voice';
import { notificationsSupported } from '../../lib/notify';
import { toast } from '../../components/Toast';
import { cx } from '../../lib/util';
import { BrightnessCard, PermissionsCard } from './DeviceSettings';
import type { Lang } from '../../store/types';

export default function SettingsPage() {
  const { t } = useT();
  const s = useSettings();
  const profile = useActiveProfile()!;
  const loc = useLocation();
  const [reset, setReset] = useState(false);
  useEffect(() => { if (loc.hash) document.querySelector(loc.hash)?.scrollIntoView(); }, [loc.hash]);

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader icon="⚙️" title={t('settings_title')} />
      <Card>
        <h2 className="font-display text-xl font-extrabold mb-2 flex items-center gap-2"><Accessibility /> {t('settings_accessibility')}</h2>
        <label className="block py-2">
          <span className="font-bold">{t('settings_textSize')}: {Math.round(s.fontScale * 100)}%</span>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-sm">A</span>
            <input type="range" min={0.9} max={1.6} step={0.05} value={s.fontScale} onChange={(e) => updateSettings({ fontScale: Number(e.target.value) })} className="flex-1 accent-teal-600 h-8" aria-label={t('settings_textSize')} />
            <span className="text-2xl font-bold">A</span>
          </div>
        </label>
        <fieldset className="py-2"><legend className="font-bold mb-2">{t('settings_theme')}</legend>
          <div className="flex gap-2">{(['light', 'dark', 'system'] as const).map((th) => <button key={th} aria-pressed={s.theme === th} onClick={() => updateSettings({ theme: th })} className={cx('rounded-2xl px-4 py-2 font-bold border-2 min-h-[44px]', s.theme === th ? 'bg-teal-600 border-teal-600 text-white' : 'border-teal-200')}>{t(`theme_${th}`)}</button>)}</div>
        </fieldset>
        <Toggle label={t('settings_highContrast')} checked={s.highContrast} onChange={(v) => updateSettings({ highContrast: v })} />
        <Toggle label={t('settings_reducedMotion')} checked={s.reducedMotion} onChange={(v) => updateSettings({ reducedMotion: v })} />
        <Toggle label={t('settings_largeTargets')} checked={s.largeTargets} onChange={(v) => updateSettings({ largeTargets: v })} />
        <Toggle label={t('settings_voiceGuidance')} description={ttsSupported() ? undefined : 'Text-to-speech is not available on this device or browser.'} checked={s.voiceGuidance} onChange={(v) => updateSettings({ voiceGuidance: v })} />
        <Toggle label={t('settings_voiceNav')} description={speechInputSupported() ? t('voice_navHint') : t('voice_unsupported')} checked={s.voiceNavigation} onChange={(v) => updateSettings({ voiceNavigation: v })} />
      </Card>

      <BrightnessCard />
      <PermissionsCard />

      <Card>
        <h2 className="font-display text-xl font-extrabold mb-3 flex items-center gap-2"><Languages /> {t('settings_language')}</h2>
        <div className="grid grid-cols-3 gap-2">
          {LANGUAGES.map((l) => <button key={l.code} aria-pressed={s.language === l.code} onClick={() => { updateSettings({ language: l.code }); saveProfile({ ...profile, language: l.code as Lang }); }} className={cx('rounded-2xl p-4 font-extrabold border-2 text-lg', s.language === l.code ? 'bg-teal-600 border-teal-600 text-white' : 'border-teal-200')}>{l.native}<span className="block text-xs font-semibold opacity-80">{l.label}</span></button>)}
        </div>
        <p className="text-sm text-ink-500 mt-2">Voice input/output uses your browser’s speech engines (en-IN, kn-IN, hi-IN); availability varies by device. New languages can be added in <code>src/i18n</code>.</p>
      </Card>

      <Card>
        <h2 className="font-display text-xl font-extrabold mb-3 flex items-center gap-2"><Siren /> {t('settings_emergency')}</h2>
        <div className="space-y-3">
          <Field label={t('sos_emergencyNumber')}><Input value={s.emergencyNumber} onChange={(e) => updateSettings({ emergencyNumber: e.target.value })} inputMode="tel" /></Field>
          <Field label={t('settings_address')}><Input value={s.homeAddress} onChange={(e) => updateSettings({ homeAddress: e.target.value })} /></Field>
          <Field label={t('settings_medical')}><textarea className={inputCls} rows={3} value={s.medicalInfo} onChange={(e) => updateSettings({ medicalInfo: e.target.value })} /></Field>
          <p className="text-sm text-ink-500">Shown on the SOS emergency card on this device only.</p>
        </div>
      </Card>

      <CloudSection />

      <Card>
        <h2 className="font-display text-xl font-extrabold mb-3 flex items-center gap-2"><Lock /> {t('settings_privacy')}</h2>
        <ul className="list-disc ml-5 text-sm space-y-1 mb-4">
          <li>Data is stored on this device. Cloud sync only happens after you sign in.</li>
          <li>Family members see only what each person (or a child’s guardian) explicitly shares.</li>
          <li>Children’s mood notes and all EASE conversations are never stored in the cloud.</li>
          <li>EASE receives only the minimum context needed for your question (no phone numbers or addresses).</li>
        </ul>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => {
            const blob = new Blob([JSON.stringify(store.get(), null, 2)], { type: 'application/json' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `life-ease-data-${new Date().toISOString().slice(0, 10)}.json`; a.click();
          }}><Download size={18} /> {t('settings_export')}</Button>
          <Button variant="danger" onClick={() => setReset(true)}><Trash2 size={18} /> {t('settings_reset')}</Button>
        </div>
      </Card>
      <ConfirmDialog open={reset} danger title={t('settings_reset')} body={t('settings_resetConfirm')} confirmLabel={t('delete')} onCancel={() => setReset(false)} onConfirm={() => { store.reset(); indexedDB.deleteDatabase('life-ease-audio'); window.location.href = '/'; }} />
    </div>
  );
}

function CloudSection() {
  const { t } = useT();
  const s = useSettings();
  const { user, configured } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [f, setF] = useState({ email: '', password: '', name: '' });
  const [busy, setBusy] = useState(false);
  const [st, setSt] = useState(getSyncStatus());
  useEffect(() => onSyncStatus(setSt), []);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); toast.success('Signed in'); } catch (e) { toast.error((e as Error).message.replace('Firebase: ', '')); } setBusy(false); };

  const checks = [
    { ok: firebaseConfigured, label: 'Firebase project configured (.env)' },
    { ok: !!user, label: 'Signed in (Firebase Authentication)' },
    { ok: st === 'synced', label: `Firestore sync (${st})` },
    { ok: !!vapidKey && notificationsSupported() && Notification.permission === 'granted', label: 'Push notifications (FCM VAPID key + permission)' },
    { ok: !!user && s.aiCloudEnabled, label: 'Cloud AI via easeChat Cloud Function (OpenAI key stored as a server secret)' },
    { ok: speechInputSupported(), label: 'Speech input available (browser or native app)' },
  ];

  return (
    <Card id="cloud" className="scroll-mt-24">
      <h2 className="font-display text-xl font-extrabold mb-3 flex items-center gap-2"><Cloud /> {t('settings_cloud')}</h2>
      <ul className="space-y-1 mb-4">{checks.map((c) => <li key={c.label} className="flex items-center gap-2 text-sm"><span aria-hidden>{c.ok ? '✅' : '⚪'}</span><span>{c.label}</span><span className="sr-only">{c.ok ? 'connected' : 'not connected'}</span></li>)}</ul>
      <Toggle label={t('settings_aiCloud')} checked={s.aiCloudEnabled} onChange={(v) => updateSettings({ aiCloudEnabled: v })} />
      {!configured ? (
        <Notice tone="warn">
          Firebase is not configured, so LIFE-EASE is running in <b>on-device mode</b>: everything works locally, EASE uses its offline engine, and caregiver alerts are unavailable. To connect: create a Firebase project, copy <code>.env.example</code> to <code>.env</code>, fill in the web config, deploy rules & functions, and set the <code>OPENAI_API_KEY</code> secret. See README.md.
        </Notice>
      ) : user ? (
        <div className="flex flex-wrap items-center gap-3 mt-2"><span>Signed in as <b>{user.displayName || user.email}</b></span><Button variant="secondary" onClick={() => signOut()}><LogOut size={16} /> Sign out</Button></div>
      ) : (
        <form className="space-y-3 mt-2" onSubmit={(e) => { e.preventDefault(); void run(() => (mode === 'in' ? signIn(f.email, f.password) : signUp(f.email, f.password, f.name))); }}>
          <div className="flex gap-2">{(['in', 'up'] as const).map((m) => <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={cx('rounded-full px-4 py-1.5 font-bold', mode === m ? 'bg-teal-600 text-white' : 'bg-teal-50 dark:bg-slate-700')}>{m === 'in' ? 'Sign in' : 'Create account'}</button>)}</div>
          {mode === 'up' && <Field label={t('name')}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>}
          <Field label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" required /></Field>
          <Field label="Password"><Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={6} required /></Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>{mode === 'in' ? 'Sign in' : 'Create account'}</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void run(signInGoogle)}>Continue with Google</Button>
          </div>
          <p className="text-xs text-ink-500">Accounts are for adults (parents, caregivers, elders). Children use a profile on the family device, managed by their guardian.</p>
        </form>
      )}
    </Card>
  );
}
