import { useEffect, useState } from 'react';
import { Sun, ShieldCheck, Mic, Camera, Bell } from 'lucide-react';
import { useSettings, updateSettings } from '../../store/store';
import { useT, type TKey } from '../../i18n';
import { Button, Card, Toggle } from '../../components/ui';
import { toast } from '../../components/Toast';
import { isNative, microphoneStatus, requestMicrophone, notificationStatus, requestNotifications, openPhoneAppSettings, type PermState } from '../../lib/device';
import { cx } from '../../lib/util';

export function BrightnessCard() {
  const { t } = useT();
  const s = useSettings();
  return (
    <Card id="brightness" className="scroll-mt-24">
      <h2 className="font-display text-xl font-extrabold mb-2 flex items-center gap-2"><Sun /> {t('settings_brightness')}</h2>
      <Toggle label={t('bright_follow')} checked={s.brightnessFollowPhone} onChange={(v) => updateSettings({ brightnessFollowPhone: v })} />
      {!s.brightnessFollowPhone && (
        <label className="block py-2">
          <span className="font-bold">{t('bright_level')}: {Math.round(s.brightness * 100)}%</span>
          <div className="flex items-center gap-3 mt-1">
            <Sun size={16} aria-hidden className="opacity-60" />
            <input type="range" min={0.1} max={1} step={0.05} value={s.brightness} onChange={(e) => updateSettings({ brightness: Number(e.target.value) })} className="flex-1 accent-teal-600 h-8" aria-label={t('bright_level')} />
            <Sun size={28} aria-hidden />
          </div>
        </label>
      )}
      <p className="text-sm text-ink-500 dark:text-slate-400 mt-1">{isNative() ? t('bright_nativeNote') : t('bright_webNote')}</p>
    </Card>
  );
}

const STATE_KEY: Record<PermState, TKey> = { granted: 'perm_allowed', denied: 'perm_blocked', prompt: 'perm_ask', unsupported: 'perm_unsupported', unknown: 'perm_unknown' };
const STATE_CLS: Record<PermState, string> = {
  granted: 'bg-mint-100 text-teal-900 dark:bg-teal-900/50 dark:text-teal-100',
  denied: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-100',
  prompt: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100',
  unsupported: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  unknown: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
};

function StatusPill({ state }: { state: PermState }) {
  const { t } = useT();
  return <span className={cx('rounded-full px-3 py-1 text-sm font-bold', STATE_CLS[state])}>{t('perm_phone')}: {t(STATE_KEY[state])}</span>;
}

export function PermissionsCard() {
  const { t } = useT();
  const s = useSettings();
  const native = isNative();
  const [mic, setMic] = useState<PermState>('unknown');
  const [notif, setNotif] = useState<PermState>('unknown');
  const refresh = () => { void microphoneStatus().then(setMic); void notificationStatus().then(setNotif); };
  useEffect(() => {
    refresh();
    // Re-check when the user comes back from the phone's settings screen.
    const onVis = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const openSettings = async () => { if (!(await openPhoneAppSettings())) toast.info(t('perm_webNote')); };
  const allowBtn = (state: PermState, ask: () => Promise<PermState>, set: (p: PermState) => void) =>
    state === 'prompt' || state === 'unknown' ? <Button size="sm" onClick={async () => set(await ask())}>{t('perm_allow')}</Button>
      : state === 'denied' && native ? <Button size="sm" variant="secondary" onClick={openSettings}>{t('perm_openSettings')}</Button> : null;

  const row = 'rounded-2xl border-2 border-teal-100 dark:border-slate-700 p-4 space-y-2';
  return (
    <Card id="permissions" className="scroll-mt-24">
      <h2 className="font-display text-xl font-extrabold mb-3 flex items-center gap-2"><ShieldCheck /> {t('settings_permissions')}</h2>
      <div className="space-y-3">
        <div className={row}>
          <Toggle label={`🎤 ${t('perm_mic')}`} description={t('perm_mic_desc')} checked={s.micEnabled} onChange={(v) => updateSettings({ micEnabled: v, ...(v ? {} : { voiceNavigation: false }) })} />
          <div className="flex flex-wrap items-center gap-2"><Mic size={16} aria-hidden className="text-teal-600" /><StatusPill state={mic} />{allowBtn(mic, requestMicrophone, setMic)}</div>
        </div>
        <div className={row}>
          <Toggle label={`📷 ${t('perm_camera')}`} description={t('perm_camera_desc')} checked={s.cameraEnabled} onChange={(v) => updateSettings({ cameraEnabled: v })} />
          <p className="flex items-start gap-2 text-sm text-ink-500 dark:text-slate-400"><Camera size={16} aria-hidden className="text-teal-600 shrink-0 mt-0.5" />{t('perm_cameraNative')}</p>
        </div>
        <div className={row}>
          <Toggle label={`🔔 ${t('perm_notif')}`} description={t('perm_notif_desc')} checked={s.remindersEnabled} onChange={(v) => updateSettings({ remindersEnabled: v })} />
          {native ? (
            <p className="flex items-start gap-2 text-sm text-ink-500 dark:text-slate-400"><Bell size={16} aria-hidden className="text-teal-600 shrink-0 mt-0.5" />{t('perm_notifNative')}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2"><Bell size={16} aria-hidden className="text-teal-600" /><StatusPill state={notif} />{allowBtn(notif, requestNotifications, setNotif)}</div>
          )}
        </div>
        <div className={row}>
          <Toggle label={`🤖 ${t('settings_aiCloud')}`} checked={s.aiCloudEnabled} onChange={(v) => updateSettings({ aiCloudEnabled: v })} />
        </div>
      </div>
      <p className="text-sm text-ink-500 dark:text-slate-400 mt-3">{t('perm_offNote')} {!native && t('perm_webNote')}</p>
      {native && <Button variant="secondary" className="mt-3" onClick={openSettings}>{t('perm_openSettings')}</Button>}
    </Card>
  );
}
