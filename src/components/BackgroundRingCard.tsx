import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import { useT } from '../i18n';
import { Button, Card } from './ui';
import { isNative } from '../lib/device';
import { askExactAlarms, askNotifications, exactAlarmsAllowed, notificationsAllowed, syncNativeReminders } from '../lib/nativeAlarms';

/** Shows whether reminders/alarms will ring when the app is closed, with buttons to fix what's missing. */
export function BackgroundRingCard() {
  const { t } = useT();
  const native = isNative();
  const [notif, setNotif] = useState<boolean | null>(null);
  const [exact, setExact] = useState<boolean | null>(null);
  const refresh = () => { if (native) { void notificationsAllowed().then(setNotif); void exactAlarmsAllowed().then(setExact); } };
  useEffect(() => {
    refresh();
    const onVis = () => { if (document.visibilityState === 'visible') { refresh(); void syncNativeReminders(true).catch(() => {}); } };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  const ok = native && notif && exact;
  return (
    <Card className="mb-5">
      <h2 className="font-display text-lg font-extrabold flex items-center gap-2 mb-1"><BellRing className="text-teal-600" aria-hidden /> {t('bg_title')}</h2>
      {!native ? <p className="text-ink-500 dark:text-slate-400">{t('bg_web')}</p> : (
        <div className="space-y-2">
          {ok && <p className="font-semibold text-teal-800 dark:text-teal-200">✅ {t('bg_ready')}</p>}
          {notif === false && <div className="flex flex-wrap items-center gap-2"><p className="flex-1 min-w-[200px]">⚠️ {t('bg_needNotif')}</p><Button size="sm" onClick={async () => { setNotif(await askNotifications()); void syncNativeReminders(true).catch(() => {}); }}>{t('bg_allowNotif')}</Button></div>}
          {exact === false && <div className="flex flex-wrap items-center gap-2"><p className="flex-1 min-w-[200px]">⚠️ {t('bg_needExact')}</p><Button size="sm" onClick={async () => { setExact(await askExactAlarms()); void syncNativeReminders(true).catch(() => {}); }}>{t('bg_allowExact')}</Button></div>}
          <p className="text-sm text-ink-500 dark:text-slate-400">🔋 {t('bg_battery')}</p>
          <p className="text-sm text-ink-500 dark:text-slate-400">📴 {t('bg_off')}</p>
        </div>
      )}
    </Card>
  );
}
