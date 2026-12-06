import { useState } from 'react';
import { Plus, Pencil, Trash2, BellRing } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile, useSettings, updateSettings } from '../../store/store';
import type { Reminder, ReminderKind } from '../../store/types';
import { useT } from '../../i18n';
import { Button, Card, Field, Input, Modal, Notice, PageHeader, Toggle, EmptyState } from '../../components/ui';
import { formatTime, hmToMinutes, cx } from '../../lib/util';
import { requestNotificationPermission, notificationsSupported, showLocalNotification } from '../../lib/notify';
import { registerPush } from '../../lib/messaging';
import { currentUser } from '../../lib/auth';
import { toast } from '../../components/Toast';
import { MicButton } from '../../components/Voice';
import { MedPhotoPicker, MedPhotoThumb } from '../../components/MedicinePhoto';
import { SoundPicker } from '../../components/SoundPicker';
import { BackgroundRingCard } from '../../components/BackgroundRingCard';
import { defaultSound } from '../../lib/sounds';
import type { ReminderSound } from '../../store/types';

const KINDS: ReminderKind[] = ['medicine', 'water', 'meal', 'wake', 'hygiene', 'school', 'bedtime', 'custom'];
const EMOJI: Record<ReminderKind, string> = { medicine: '💊', water: '💧', meal: '🍽️', wake: '⏰', hygiene: '🪥', school: '🎒', bedtime: '🌙', custom: '🔔' };
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function ReminderForm({ profileId, createdBy, existing, onDone, ownerUid }: { profileId: string; createdBy: string; existing?: Reminder; onDone: () => void; ownerUid?: string }) {
  const { t } = useT();
  const [kind, setKind] = useState<ReminderKind>(existing?.kind || 'medicine');
  const [title, setTitle] = useState(existing?.title || '');
  const [time, setTime] = useState(existing?.time || '08:00');
  const [days, setDays] = useState<number[]>(existing?.days || [0, 1, 2, 3, 4, 5, 6]);
  const [dose, setDose] = useState(existing?.dose || '');
  const [verifiedBy, setVerifiedBy] = useState(existing?.verifiedBy || '');
  const [notes, setNotes] = useState(existing?.notes || '');
  const [photos, setPhotos] = useState<string[]>(existing?.photos || []);
  const [sound, setSound] = useState<ReminderSound | undefined>(existing?.sound);
  const [err, setErr] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setErr(t('required'));
    if (!days.length) return setErr(t('reminder_days'));
    if (kind === 'medicine' && !verifiedBy.trim()) return setErr(t('reminder_verifiedBy'));
    upsert('reminders', { id: existing?.id, profileId, kind, title: title.trim(), time, days, dose: kind === 'medicine' ? dose.trim() : undefined, verifiedBy: kind === 'medicine' ? verifiedBy.trim() : undefined, photos: kind === 'medicine' && photos.length ? photos : undefined, notes, sound: sound || defaultSound(kind), snoozeMin: existing?.snoozeMin, enabled: existing?.enabled ?? true, createdBy, ...(ownerUid ? { _ownerUid: ownerUid } : {}) });
    toast.success(t('saved'));
    onDone();
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="font-bold mb-2">{t('reminder_kind')}</legend>
        <div className="grid grid-cols-4 gap-2">
          {KINDS.map((k) => (
            <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={cx('rounded-2xl border-2 p-2 text-center text-xs font-bold min-h-[64px]', kind === k ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/40' : 'border-teal-100 dark:border-slate-600')}>
              <span className="block text-2xl" aria-hidden>{EMOJI[k]}</span>{t(`kind_${k}` as 'kind_water')}
            </button>
          ))}
        </div>
      </fieldset>
      <Field label={t('title')}>
        <div className="flex gap-2"><Input value={title} onChange={(e) => { setTitle(e.target.value); setErr(''); }} placeholder={kind === 'medicine' ? 'e.g. BP tablet' : ''} /><MicButton onFinal={setTitle} onText={setTitle} /></div>
      </Field>
      <Field label={t('reminder_time')}><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} required /></Field>
      <fieldset>
        <legend className="font-bold mb-2">{t('reminder_days')}</legend>
        <div className="flex gap-1.5">
          {DAYS.map((d, i) => (
            <button type="button" key={i} aria-pressed={days.includes(i)} aria-label={['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]} onClick={() => setDays((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))} className={cx('h-11 w-11 rounded-full font-extrabold border-2', days.includes(i) ? 'bg-teal-600 border-teal-600 text-white' : 'border-teal-200')}>{d}</button>
          ))}
        </div>
      </fieldset>
      {kind === 'medicine' && (
        <>
          <Notice tone="safety">{t('elderly_medDisclaimer')}</Notice>
          <Field label={t('reminder_dose')} hint="Copy exactly from the prescription. LIFE-EASE never calculates or suggests doses."><Input value={dose} onChange={(e) => setDose(e.target.value)} /></Field>
          <Field label={t('reminder_verifiedBy')}><Input value={verifiedBy} onChange={(e) => { setVerifiedBy(e.target.value); setErr(''); }} placeholder="e.g. your doctor / caregiver (caregiver)" /></Field>
          <MedPhotoPicker value={photos} onChange={setPhotos} />
        </>
      )}
      <SoundPicker value={sound || defaultSound(kind)} onChange={setSound} />
      <Field label={`${t('notes')} (${t('optional')})`}><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      {err && <p role="alert" className="text-red-600 font-bold">{err}</p>}
      <Button type="submit" size="lg" className="w-full">{t('save')}</Button>
    </form>
  );
}

export default function Reminders() {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const settings = useSettings();
  const items = useItems('reminders');
  const [editing, setEditing] = useState<Reminder | 'new' | null>(null);
  const [filter, setFilter] = useState<'all' | ReminderKind>('all');
  const [perm, setPerm] = useState(notificationsSupported() ? Notification.permission : 'unsupported');
  const list = items.filter((r) => filter === 'all' || r.kind === filter).sort((a, b) => hmToMinutes(a.time) - hmToMinutes(b.time));

  return (
    <div>
      <PageHeader icon="🔔" title={t('reminder_title')} actions={<Button onClick={() => setEditing('new')}><Plus size={18} /> {t('reminder_new')}</Button>} />
      <Card className="mb-5">
        <div className="flex flex-wrap items-center gap-3">
          <BellRing className="text-teal-600" />
          <div className="flex-1 min-w-[200px]">
            <Toggle checked={settings.remindersEnabled} onChange={(v) => updateSettings({ remindersEnabled: v })} label={t('reminder_permission')} description={t('reminder_permNote')} />
          </div>
          {perm !== 'granted' && perm !== 'unsupported' && (
            <Button variant="soft" onClick={async () => { const r = await requestNotificationPermission(); setPerm(r); if (r === 'granted') { toast.success('Notifications on'); const u = currentUser(); if (u) void registerPush(u.uid); } else toast.error('Notifications were not allowed.'); }}>{t('reminder_permission')}</Button>
          )}
          {perm === 'granted' && <Button variant="ghost" size="sm" onClick={async () => toast[(await showLocalNotification('LIFE-EASE', '🔔 Test reminder')) ? 'success' : 'error']('Test notification')}>Test</Button>}
          {perm === 'unsupported' && <span className="text-sm text-ink-500">This browser doesn’t support notifications; in-app alerts still work.</span>}
        </div>
      </Card>
      <BackgroundRingCard />
      <div className="flex flex-wrap gap-2 mb-4">
        {(['all', ...KINDS] as const).map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)} className={cx('rounded-full px-3 py-1.5 font-bold text-sm min-h-[40px]', filter === k ? 'bg-teal-600 text-white' : 'bg-white dark:bg-slate-800 border border-teal-100 dark:border-slate-700')}>
            {k === 'all' ? t('all') : `${EMOJI[k]} ${t(`kind_${k}` as 'kind_water')}`}
          </button>
        ))}
      </div>
      {list.length === 0 ? <EmptyState emoji="🔔" text={t('nothingYet')} action={<Button onClick={() => setEditing('new')}>{t('reminder_new')}</Button>} /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((r) => (
            <Card key={r.id} as="article" className={cx('flex flex-wrap min-[360px]:flex-nowrap gap-4 items-start', !r.enabled && 'opacity-60')}>
              <MedPhotoThumb photos={r.kind === 'medicine' ? r.photos : undefined} title={r.title} detail={r.dose} size={72} fallback={EMOJI[r.kind]} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-teal-700 dark:text-teal-300">{formatTime(r.time)} · {r.days.length === 7 ? 'Every day' : r.days.map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ')}</p>
                <p className="text-lg font-extrabold">{r.title}</p>
                {r.dose && <p>{r.dose}</p>}
                {r.verifiedBy && <p className="text-sm text-ink-500 dark:text-slate-400">✔ {t('reminder_verifiedBy').split('(')[0]}: {r.verifiedBy}</p>}
                {r.notes && <p className="text-sm">{r.notes}</p>}
              </div>
              <div className="flex flex-col items-end gap-1">
                <Toggle label={t('reminder_enabled')} checked={r.enabled} onChange={(v) => upsert('reminders', { ...r, enabled: v })} />
                <div className="flex">
                  <button className="p-2 rounded-full hover:bg-teal-50 dark:hover:bg-slate-700" aria-label={`${t('edit')} ${r.title}`} onClick={() => setEditing(r)}><Pencil size={18} /></button>
                  <button className="p-2 rounded-full hover:bg-red-50 text-red-600" aria-label={`${t('delete')} ${r.title}`} onClick={() => { remove('reminders', r.id); toast.success(t('deleted')); }}><Trash2 size={18} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('reminder_new') : t('edit')}>
        {editing && <ReminderForm profileId={profile.id} createdBy={profile.id} existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
