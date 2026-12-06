import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile } from '../../store/store';
import type { Reminder, ReminderSound } from '../../store/types';
import { useT } from '../../i18n';
import { Button, Card, Field, Input, Modal, PageHeader, Toggle, EmptyState } from '../../components/ui';
import { SoundPicker } from '../../components/SoundPicker';
import { BackgroundRingCard } from '../../components/BackgroundRingCard';
import { SOUNDS, soundOf } from '../../lib/sounds';
import { formatTime, hmToMinutes, cx } from '../../lib/util';
import { toast } from '../../components/Toast';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SNOOZE = [5, 10, 15];

/** Minutes from now until this alarm next rings, or null. */
function minutesUntil(r: Reminder, now = new Date()) {
  const target = hmToMinutes(r.time);
  const cur = now.getHours() * 60 + now.getMinutes();
  for (let add = 0; add <= 7; add++) {
    const day = (now.getDay() + add) % 7;
    if (!r.days.includes(day)) continue;
    const mins = add * 1440 + target - cur;
    if (mins > 0) return mins;
  }
  return null;
}

function AlarmForm({ existing, profileId, onDone }: { existing?: Reminder; profileId: string; onDone: () => void }) {
  const { t } = useT();
  const [time, setTime] = useState(existing?.time || '06:30');
  const [title, setTitle] = useState(existing?.title || t('kind_wake'));
  const [days, setDays] = useState<number[]>(existing?.days || [1, 2, 3, 4, 5]);
  const [sound, setSound] = useState<ReminderSound>(existing ? soundOf(existing) : 'sunrise');
  const [snoozeMin, setSnooze] = useState(existing?.snoozeMin ?? 10);
  const chip = (on: boolean) => cx('rounded-full px-4 py-2 font-bold border-2 min-h-[44px]', on ? 'bg-teal-600 border-teal-600 text-white' : 'border-teal-200 dark:border-slate-600');
  return (
    <form className="space-y-5" onSubmit={(e) => {
      e.preventDefault();
      if (!days.length) return toast.error(t('reminder_days'));
      upsert('reminders', { id: existing?.id, profileId, kind: 'wake', title: title.trim() || t('kind_wake'), time, days, sound, snoozeMin, enabled: existing?.enabled ?? true, createdBy: profileId });
      toast.success(t('saved'));
      onDone();
    }}>
      <label className="block text-center">
        <span className="sr-only">{t('reminder_time')}</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required className="font-display text-5xl font-extrabold text-center w-full rounded-3xl border-2 border-teal-200 dark:border-slate-600 bg-white dark:bg-slate-800 py-4" />
      </label>
      <Field label={t('alarm_label')}><Input value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} /></Field>
      <fieldset>
        <legend className="font-bold mb-2">{t('reminder_days')}</legend>
        <div className="flex flex-wrap gap-2 mb-2">
          <button type="button" className={chip(days.length === 7)} onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}>{t('alarm_everyDay')}</button>
          <button type="button" className={chip(days.join() === '1,2,3,4,5')} onClick={() => setDays([1, 2, 3, 4, 5])}>{t('alarm_weekdays')}</button>
        </div>
        <div className="flex gap-1.5">
          {DAYS.map((d, i) => (
            <button type="button" key={i} aria-pressed={days.includes(i)} aria-label={DAY_NAMES[i]} onClick={() => setDays((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i].sort()))} className={cx('h-11 w-11 rounded-full font-extrabold border-2', days.includes(i) ? 'bg-teal-600 border-teal-600 text-white' : 'border-teal-200')}>{d}</button>
          ))}
        </div>
      </fieldset>
      <SoundPicker value={sound} onChange={setSound} label={t('alarm_sound')} />
      <fieldset>
        <legend className="font-bold mb-2">😴 {t('alarm_snooze')}</legend>
        <div className="flex gap-2">{SNOOZE.map((m) => <button type="button" key={m} aria-pressed={snoozeMin === m} className={chip(snoozeMin === m)} onClick={() => setSnooze(m)}>{m} {t('minutes')}</button>)}</div>
      </fieldset>
      <Button type="submit" size="lg" className="w-full">{t('save')}</Button>
    </form>
  );
}

export default function Alarms() {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const alarms = useItems('reminders').filter((r) => r.kind === 'wake').sort((a, b) => hmToMinutes(a.time) - hmToMinutes(b.time));
  const [editing, setEditing] = useState<Reminder | 'new' | null>(null);
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(id); }, []);
  const next = alarms.filter((a) => a.enabled).map((a) => ({ a, m: minutesUntil(a) })).filter((x) => x.m !== null).sort((x, y) => x.m! - y.m!)[0];

  return (
    <div className="max-w-3xl">
      <PageHeader icon="⏰" title={t('alarm_title')} actions={<Button onClick={() => setEditing('new')}><Plus size={18} /> {t('alarm_new')}</Button>} />
      {next && (
        <Card className="mb-5 text-center bg-gradient-to-br from-amber-50 via-white to-sky-100 dark:from-amber-900/30 dark:via-slate-800 dark:to-slate-800">
          <p className="font-bold text-ink-500 dark:text-slate-400">{t('alarm_next')}</p>
          <p className="font-display text-5xl font-extrabold text-teal-800 dark:text-teal-200">{formatTime(next.a.time)}</p>
          <p className="font-semibold mt-1">{t('alarm_in')} {Math.floor(next.m! / 60)} {t('alarm_hours')} {next.m! % 60} {t('alarm_mins')}</p>
        </Card>
      )}
      <BackgroundRingCard />
      {alarms.length === 0 ? <EmptyState emoji="⏰" text={t('alarm_none')} action={<Button onClick={() => setEditing('new')}>{t('alarm_new')}</Button>} /> : (
        <div className="grid grid-cols-1 gap-4">
          {alarms.map((a) => {
            const snd = SOUNDS.find((s) => s.id === soundOf(a))!;
            return (
              <Card key={a.id} as="article" className={cx('flex flex-wrap min-[360px]:flex-nowrap items-center gap-4', !a.enabled && 'opacity-60')}>
                <div className="flex-1 min-w-0">
                  <p className="font-display text-4xl font-extrabold">{formatTime(a.time)}</p>
                  <p className="font-bold">{a.title}</p>
                  <p className="text-sm text-ink-500 dark:text-slate-400">{a.days.length === 7 ? t('alarm_everyDay') : a.days.join() === '1,2,3,4,5' ? t('alarm_weekdays') : a.days.map((d) => DAY_NAMES[d]).join(', ')} · {snd.emoji} {t(snd.key)}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Toggle label={t('reminder_enabled')} checked={a.enabled} onChange={(v) => upsert('reminders', { ...a, enabled: v })} />
                  <div className="flex">
                    <button className="p-2 rounded-full hover:bg-teal-50 dark:hover:bg-slate-700" aria-label={`${t('edit')} ${a.title} ${a.time}`} onClick={() => setEditing(a)}><Pencil size={18} /></button>
                    <button className="p-2 rounded-full hover:bg-red-50 text-red-600" aria-label={`${t('delete')} ${a.title} ${a.time}`} onClick={() => { remove('reminders', a.id); toast.success(t('deleted')); }}><Trash2 size={18} /></button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('alarm_new') : t('edit')}>
        {editing && <AlarmForm profileId={profile.id} existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
