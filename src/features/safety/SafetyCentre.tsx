import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Siren, ShieldAlert, MessageCircleHeart, House, WifiOff, CheckCircle2 } from 'lucide-react';
import { useActiveProfile, useItems, upsert, useSettings, useAppState } from '../../store/store';
import { useT } from '../../i18n';
import { Button, Card, Notice, PageHeader, Toggle, Select } from '../../components/ui';
import { openSOS, SOSButton } from '../../components/SOS';
import { SAFETY_TIPS } from '../../data/moods';
import { CallButton } from '../../components/CallButton';
import { SpeakButton } from '../../components/Voice';
import { logActivity } from '../../lib/activity';
import { GUIDES } from '../../data/guides';
import { cx } from '../../lib/util';
import { toast } from '../../components/Toast';
import { useAuth } from '../../lib/auth';

export default function SafetyCentre() {
  const { t, p } = useT();
  const contacts = useItems('trusted_contacts');
  const settings = useSettings();
  return (
    <div className="space-y-6">
      <PageHeader icon="🛡️" title={t('safety_title')} />
      <section className="rounded-4xl bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950 dark:to-slate-900 border-2 border-red-200 dark:border-red-900 p-6 text-center">
        <h2 className="font-display text-2xl font-extrabold mb-4">{t('sos_title')}</h2>
        <SOSButton className="text-2xl px-10 py-6" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          <button onClick={() => openSOS('emergency')} className="rounded-3xl bg-red-600 text-white p-4 font-extrabold flex flex-col items-center gap-2 min-h-[110px]"><Siren size={32} />{t('sos_emergency')}</button>
          <button onClick={() => openSOS('unsafe')} className="rounded-3xl bg-orange-500 text-white p-4 font-extrabold flex flex-col items-center gap-2 min-h-[110px]"><ShieldAlert size={32} />{t('sos_unsafe')}</button>
          <button onClick={() => openSOS('talk')} className="rounded-3xl bg-teal-600 text-white p-4 font-extrabold flex flex-col items-center gap-2 min-h-[110px]"><MessageCircleHeart size={32} />{t('sos_talk')}</button>
        </div>
        <p className="mt-4 text-sm text-ink-700 dark:text-slate-300">{t('sos_emergencyNumber')}: <b>{settings.emergencyNumber}</b> · Every call asks for confirmation. LIFE-EASE never claims help was contacted unless it actually was.</p>
      </section>

      <SafeAtHome />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="font-display text-xl font-extrabold mb-3">📋 {t('safety_tips')}</h2>
          <ul className="space-y-2">
            {SAFETY_TIPS.map((s, i) => <li key={i} className="flex items-center gap-3 rounded-2xl bg-cream-100 dark:bg-slate-700 p-3"><span className="text-2xl" aria-hidden>{s.icon}</span><span className="flex-1 font-semibold">{p(s.text)}</span><SpeakButton text={p(s.text)} /></li>)}
          </ul>
        </Card>
        <Card>
          <h2 className="font-display text-xl font-extrabold mb-3">📞 {t('contacts_title')}</h2>
          <div className="grid gap-2">{contacts.map((c) => <CallButton key={c.id} contact={c} />)}</div>
          {contacts.length === 0 && <Notice tone="warn">{t('sos_noContacts')}</Notice>}
          <Link to="/contacts" className="inline-block mt-3 font-bold underline text-teal-700 dark:text-teal-300">{t('contacts_add')} →</Link>
        </Card>
      </div>
      <OfflineLifeline />
    </div>
  );
}

function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setN(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return n;
}

function SafeAtHome() {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const sessions = useItems('safe_home_sessions');
  const active = sessions.find((s) => !s.endedAt);
  const [every, setEvery] = useState('30');
  const [notify, setNotify] = useState(true);
  const now = useNow();
  const { user } = useAuth();
  const caregivers = useAppState((s) => s.family_links.filter((l) => !l.deleted && l.ownerProfileId === profile.id && l.status === 'approved' && l.permissions.includes('sos')));
  const left = active ? Math.max(0, active.nextCheckInAt - now) : 0;
  const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);

  return (
    <section id="safe-home" className="scroll-mt-24">
      <Card className={cx(active && (active.missed ? 'ring-4 ring-red-400' : 'ring-4 ring-mint-300'))}>
        <div className="flex flex-wrap items-start gap-4">
          <House size={40} className="text-teal-600" aria-hidden />
          <div className="flex-1 min-w-[240px]">
            <h2 className="font-display text-2xl font-extrabold">{t('sah_title')}</h2>
            <p className="text-ink-700 dark:text-slate-300">{t('sah_desc')}</p>
          </div>
        </div>
        <Notice tone="info">{t('sah_notAuto')}</Notice>
        {!active ? (
          <div className="mt-4 grid sm:grid-cols-3 gap-4 items-end">
            <label className="block"><span className="font-bold block mb-1">{t('sah_every')}</span>
              <Select label={t('sah_every')} value={every} onChange={setEvery} options={['1', '15', '30', '60', '90', '120'].map((m) => ({ value: m, label: `${m} ${t('minutes')}` }))} />
            </label>
            <div className="sm:col-span-2"><Toggle checked={notify} onChange={setNotify} label={t('sah_notifyCare')} description={caregivers.length ? `${caregivers.length} approved caregiver(s)${user ? '' : ' · alerts need cloud sign-in'}` : 'No caregiver has SOS sharing approval yet (Family & Care → permissions).'} /></div>
            <Button size="lg" className="sm:col-span-3" onClick={() => {
              const n = Date.now();
              upsert('safe_home_sessions', { profileId: profile.id, startedAt: n, checkInEvery: Number(every), nextCheckInAt: n + Number(every) * 60000, missed: false, notifyCaregivers: notify, checkins: [] });
              toast.success(t('sah_active'));
            }}>🏠 {t('sah_start')}</Button>
          </div>
        ) : (
          <div className="mt-4 text-center">
            <p className="font-bold text-teal-700 dark:text-teal-300">{active.missed ? `⚠️ ${t('sah_missed')}` : `✅ ${t('sah_active')}`}</p>
            <p className="text-sm">{t('sah_nextCheck')}</p>
            <p className={cx('font-display text-6xl font-extrabold my-2', active.missed && 'text-red-600')} aria-live="off">{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</p>
            <p className="text-sm text-ink-500 dark:text-slate-400">{active.checkins.length} check-ins · every {active.checkInEvery} min{active.notifyCaregivers ? ' · caregivers alerted if missed (when connected)' : ''}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Button size="xl" onClick={() => {
                upsert('safe_home_sessions', { ...active, missed: false, checkins: [...active.checkins, Date.now()], nextCheckInAt: Date.now() + active.checkInEvery * 60000 });
                logActivity(profile.id, 'checkin', 'Safe-at-Home check-in');
                toast.success(t('kids_wellDone'));
              }}><CheckCircle2 /> {t('sah_checkIn')}</Button>
              <Button size="lg" variant="secondary" onClick={() => { upsert('safe_home_sessions', { ...active, endedAt: Date.now() }); toast.success(t('sah_end')); }}>{t('sah_end')}</Button>
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}

function OfflineLifeline() {
  const { t, p } = useT();
  const [swReady, setSwReady] = useState<boolean | null>(null);
  useEffect(() => { void navigator.serviceWorker?.getRegistration().then((r) => setSwReady(!!r?.active)); }, []);
  const contacts = useItems('trusted_contacts').length;
  const routines = useItems('routines').length;
  const notes = useItems('notes').length;
  return (
    <Card>
      <h2 className="font-display text-xl font-extrabold mb-2 flex items-center gap-2"><WifiOff className="text-teal-600" /> Offline Lifeline</h2>
      <p className="mb-3">These work without internet on this device:</p>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        <li className="rounded-xl bg-mint-50 dark:bg-slate-700 p-3">✅ {contacts} trusted contacts & one-tap calling</li>
        <li className="rounded-xl bg-mint-50 dark:bg-slate-700 p-3">✅ {routines} routines, reminders & check-ins</li>
        <li className="rounded-xl bg-mint-50 dark:bg-slate-700 p-3">✅ {GUIDES.length} visual guides ({GUIDES.slice(0, 2).map((g) => p(g.title)).join(', ')}…)</li>
        <li className="rounded-xl bg-mint-50 dark:bg-slate-700 p-3">✅ {notes} notes, voice notes & saved belongings</li>
        <li className="rounded-xl bg-mint-50 dark:bg-slate-700 p-3">✅ Basic safety guidance & Offline EASE</li>
        <li className="rounded-xl bg-amber-50 dark:bg-amber-900/30 p-3">☁️ Needs internet: cloud AI, caregiver push alerts, family sync</li>
      </ul>
      <p className="text-sm">App shell cached for offline use: <b>{swReady === null ? '…' : swReady ? 'Yes' : 'Not yet (installs on first production load)'}</b>. Changes made offline sync to Firebase automatically when the connection returns.</p>
      <p className="text-xs text-ink-500 mt-1">{t('offline_banner')}</p>
    </Card>
  );
}
