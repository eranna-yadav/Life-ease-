import { useEffect, useState } from 'react';
import { Phone, Siren, ShieldAlert, MessageCircleHeart, ArrowLeft, Bot } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Modal, Button, ConfirmDialog, Notice, Toggle } from './ui';
import { useT } from '../i18n';
import { useActiveProfile, useItems, useSettings, upsert } from '../store/store';
import type { AssistanceType, TrustedContact } from '../store/types';
import { notifyCaregivers } from '../lib/messaging';
import { useAuth } from '../lib/auth';
import { cx } from '../lib/util';

let openFn: (type?: AssistanceType) => void = () => {};
export const openSOS = (type?: AssistanceType) => openFn(type);

export function SOSButton({ className, compact }: { className?: string; compact?: boolean }) {
  const { t } = useT();
  return (
    <button
      onClick={() => openSOS()}
      className={cx('inline-flex items-center gap-2 rounded-full bg-red-600 text-white font-extrabold shadow-lg hover:bg-red-700 focus-visible:ring-4 focus-visible:ring-red-300 animate-pulseRing', compact ? 'px-3 sm:px-4 py-2 min-h-[44px]' : 'px-6 py-3 text-lg min-h-[56px]', className)}
      aria-label={t('sos_button')}
    >
      <Siren aria-hidden /> {compact ? 'SOS' : t('sos_button')}
    </button>
  );
}

const TYPES: { type: AssistanceType; key: 'sos_emergency' | 'sos_unsafe' | 'sos_talk'; icon: typeof Siren; cls: string; tip: 'sos_stayCalm' | 'sos_unsafeTips' | 'sos_talkTips' }[] = [
  { type: 'emergency', key: 'sos_emergency', icon: Siren, cls: 'bg-red-600 hover:bg-red-700 text-white', tip: 'sos_stayCalm' },
  { type: 'unsafe', key: 'sos_unsafe', icon: ShieldAlert, cls: 'bg-orange-500 hover:bg-orange-600 text-white', tip: 'sos_unsafeTips' },
  { type: 'talk', key: 'sos_talk', icon: MessageCircleHeart, cls: 'bg-teal-600 hover:bg-teal-700 text-white', tip: 'sos_talkTips' },
];

export function SOSHost() {
  const { t } = useT();
  const nav = useNavigate();
  const profile = useActiveProfile();
  const settings = useSettings();
  const contacts = useItems('trusted_contacts');
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<AssistanceType | null>(null);
  const [confirm, setConfirm] = useState<TrustedContact | { name: string; phone: string; id?: undefined } | null>(null);
  const [alsoNotify, setAlsoNotify] = useState(true);
  const [result, setResult] = useState<{ tone: 'success' | 'warn' | 'info'; text: string }[]>([]);

  useEffect(() => {
    openFn = (ty) => { setOpen(true); setType(ty || null); setResult([]); setAlsoNotify(ty !== 'talk'); };
  }, []);

  const close = () => { setOpen(false); setType(null); setConfirm(null); };
  const meta = TYPES.find((x) => x.type === type);

  const sorted = [...contacts].sort((a, b) => {
    if (type === 'emergency') return Number(!!b.isEmergencyService) - Number(!!a.isEmergencyService);
    if (type === 'talk') return Number(!!a.isEmergencyService) - Number(!!b.isEmergencyService);
    return 0;
  });
  const hasEmergencyNumber = contacts.some((c) => c.phone === settings.emergencyNumber);

  const doCall = async () => {
    if (!confirm || !type || !profile) return;
    const c = confirm;
    setConfirm(null);
    const req = upsert('assistance_requests', { profileId: profile.id, type, status: 'call_opened', contactId: c.id, detail: `Call to ${c.name}` });
    // Opening tel: hands the call to the phone. We cannot verify that the call connected.
    window.location.href = `tel:${c.phone.replace(/\s/g, '')}`;
    const msgs: { tone: 'success' | 'warn' | 'info'; text: string }[] = [{ tone: 'info', text: t('sos_callOpened', { name: c.name }) }];
    if (alsoNotify && type !== 'talk') {
      const r = await notifyCaregivers(type, profile.id, `${profile.name} used SOS: ${t(meta!.key)}`, !!user);
      if (r.ok && r.delivered > 0) {
        msgs.push({ tone: 'success', text: t('sos_notified', { n: r.delivered }) });
        upsert('assistance_requests', { ...req, status: 'notified' });
      } else if (r.ok) {
        msgs.push({ tone: 'warn', text: t('sos_notifyFailed') + ' (0 devices registered)' });
        upsert('assistance_requests', { ...req, status: 'notify_failed' });
      } else if (r.reason === 'not_configured' || r.reason === 'not_signed_in') {
        msgs.push({ tone: 'warn', text: t('sos_notifyUnavailable') });
        upsert('assistance_requests', { ...req, status: 'notify_unavailable' });
      } else {
        msgs.push({ tone: 'warn', text: t('sos_notifyFailed') });
        upsert('assistance_requests', { ...req, status: 'notify_failed' });
      }
    }
    setResult(msgs);
  };

  return (
    <>
      <Modal open={open} onClose={close} title={t('sos_title')} tone="danger" wide>
        {!type ? (
          <div className="space-y-4">
            <p className="text-xl font-bold text-ink-900 dark:text-white">{t('sos_choose')}</p>
            {TYPES.map(({ type: ty, key, icon: Icon, cls }) => (
              <button key={ty} onClick={() => { setType(ty); setAlsoNotify(ty !== 'talk'); }} className={cx('w-full flex items-center gap-4 rounded-3xl p-5 text-left text-xl font-extrabold min-h-[80px] focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-red-300', cls)}>
                <Icon size={36} aria-hidden /> {t(key)}
              </button>
            ))}
            <a href={`tel:${settings.emergencyNumber}`} onClick={(e) => { e.preventDefault(); setType('emergency'); setConfirm({ name: `${t('sos_emergencyNumber')} ${settings.emergencyNumber}`, phone: settings.emergencyNumber }); }} className="block text-center text-red-700 dark:text-red-300 font-bold underline py-2">
              {t('sos_emergencyNumber')}: {settings.emergencyNumber}
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            <button onClick={() => { setType(null); setResult([]); }} className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-200 font-bold"><ArrowLeft size={18} /> {t('back')}</button>
            <div className={cx('rounded-3xl p-4 text-white text-lg font-bold', meta?.cls)}>{t(meta!.key)}</div>
            <Notice tone="safety">{t(meta!.tip)}</Notice>
            {result.map((r, i) => <Notice key={i} tone={r.tone}>{r.text}</Notice>)}
            {type !== 'talk' && <Toggle checked={alsoNotify} onChange={setAlsoNotify} label={t('sos_notify')} />}
            <div className="grid gap-3 sm:grid-cols-2">
              {type === 'emergency' && !hasEmergencyNumber && (
                <Button variant="danger" size="xl" onClick={() => setConfirm({ name: `${t('sos_emergencyNumber')} ${settings.emergencyNumber}`, phone: settings.emergencyNumber })}>
                  <Phone /> {settings.emergencyNumber}
                </Button>
              )}
              {sorted.map((c) => (
                <button key={c.id} onClick={() => setConfirm(c)} className={cx('flex items-center gap-3 rounded-3xl border-2 p-4 text-left min-h-[72px] focus-visible:ring-4 focus-visible:ring-teal-300', c.isEmergencyService ? 'border-red-300 bg-red-50 dark:bg-red-900/30' : 'border-teal-200 bg-white dark:bg-slate-800 dark:border-slate-600')}>
                  <span className={cx('grid h-12 w-12 place-items-center rounded-full text-white shrink-0', c.isEmergencyService ? 'bg-red-600' : 'bg-teal-600')}><Phone aria-hidden /></span>
                  <span>
                    <span className="block text-lg font-extrabold text-ink-900 dark:text-white">{c.name}</span>
                    <span className="block text-sm text-ink-500 dark:text-slate-300">{c.relation} · {c.phone}</span>
                  </span>
                </button>
              ))}
              {type === 'talk' && (
                <Button variant="soft" size="xl" onClick={() => { close(); nav('/ease'); }}><Bot /> {t('mood_askEase')}</Button>
              )}
            </div>
            {contacts.length === 0 && <Notice tone="warn">{t('sos_noContacts')} <button className="underline font-bold" onClick={() => { close(); nav('/contacts'); }}>{t('contacts_add')}</button></Notice>}
            {(settings.medicalInfo || settings.homeAddress) && type === 'emergency' && (
              <div className="rounded-2xl bg-white dark:bg-slate-800 border border-red-200 p-4">
                <h3 className="font-extrabold mb-1">{t('sos_emergencyInfo')}</h3>
                {profile && <p><b>{t('name')}:</b> {profile.name}</p>}
                {settings.homeAddress && <p><b>{t('settings_address')}:</b> {settings.homeAddress}</p>}
                {settings.medicalInfo && <p><b>{t('notes')}:</b> {settings.medicalInfo}</p>}
              </div>
            )}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!confirm} danger title={t('sos_confirmCall', { name: confirm?.name || '' })} body={confirm?.phone} confirmLabel={`${t('call')} ${confirm?.name || ''}`} onConfirm={doCall} onCancel={() => setConfirm(null)} />
    </>
  );
}

