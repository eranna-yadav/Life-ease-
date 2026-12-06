import { useState } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile } from '../../store/store';
import { useT } from '../../i18n';
import { Button, Card, Field, Input, PageHeader, Select, EmptyState } from '../../components/ui';
import { logActivity, undoActivity } from '../../lib/activity';
import { formatTime, todayKey, cx } from '../../lib/util';
import { toast } from '../../components/Toast';
import { MicButton } from '../../components/Voice';

const SUBJECT_COLORS: Record<string, string> = { Maths: 'bg-sky-100 text-sky-900', Science: 'bg-mint-100 text-teal-900', English: 'bg-purple-100 text-purple-900', Kannada: 'bg-yellow-100 text-yellow-900', Hindi: 'bg-orange-100 text-orange-900', 'Social Studies': 'bg-pink-100 text-pink-900', Other: 'bg-slate-100 text-slate-900' };

export default function Homework() {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const tasks = useItems('tasks');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Maths');
  const [due, setDue] = useState(todayKey());
  const [time, setTime] = useState('17:00');
  const [kind, setKind] = useState<'homework' | 'study'>('homework');
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return toast.error(t('required'));
    upsert('tasks', { profileId: profile.id, title: title.trim(), subject, due: kind === 'homework' ? due : undefined, time, done: false, kind });
    setTitle('');
    toast.success(t('saved'));
  };
  const toggle = (id: string) => {
    const tk = tasks.find((x) => x.id === id)!;
    upsert('tasks', { ...tk, done: !tk.done });
    if (!tk.done) { logActivity(profile.id, 'homework_done', tk.title, `hw:${tk.id}`); toast.success(`⭐ ${t('kids_wellDone')}`); } else undoActivity(profile.id, `hw:${tk.id}`);
  };
  const homework = tasks.filter((x) => x.kind === 'homework').sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '').localeCompare(b.due || ''));
  const study = tasks.filter((x) => x.kind === 'study').sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  return (
    <div>
      <PageHeader icon="📚" title={t('nav_homework')} />
      <Card className="mb-6">
        <form onSubmit={add} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2"><Field label={t('title')}><div className="flex gap-2"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Maths page 12" /><MicButton onFinal={setTitle} /></div></Field></div>
          <Field label="Subject"><Select label="Subject" value={subject} onChange={setSubject} options={Object.keys(SUBJECT_COLORS).map((s) => ({ value: s, label: s }))} /></Field>
          <Field label={t('reminder_kind')}><Select label={t('reminder_kind')} value={kind} onChange={(v) => setKind(v as 'homework')} options={[{ value: 'homework', label: t('kids_homework') }, { value: 'study', label: t('kids_studyTime') }]} /></Field>
          {kind === 'homework' ? <Field label={t('cal_date')}><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field> : <span />}
          <Field label={t('time')}><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          <Button type="submit" className="lg:col-span-6"><Plus size={18} /> {t('add')}</Button>
        </form>
      </Card>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="font-display text-xl font-extrabold mb-3">✏️ {t('kids_homework')}</h2>
          {homework.length === 0 ? <EmptyState emoji="🎉" text={t('nothingYet')} /> : (
            <ul className="space-y-2">
              {homework.map((h) => (
                <li key={h.id} className={cx('flex items-center gap-3 rounded-2xl border-2 p-3', h.done ? 'border-mint-300 bg-mint-50 dark:bg-teal-900/30' : 'border-teal-100 dark:border-slate-700')}>
                  <button onClick={() => toggle(h.id)} aria-pressed={h.done} aria-label={`${t('routine_markDone')}: ${h.title}`} className={cx('grid h-11 w-11 place-items-center rounded-xl border-2', h.done ? 'bg-teal-500 border-teal-500 text-white' : 'border-teal-300 text-transparent')}><Check strokeWidth={3} /></button>
                  <div className="flex-1">
                    <p className={cx('font-bold', h.done && 'line-through opacity-60')}>{h.title}</p>
                    <p className="text-sm"><span className={cx('rounded-full px-2 py-0.5 text-xs font-bold mr-2', SUBJECT_COLORS[h.subject || 'Other'])}>{h.subject}</span>{h.due === todayKey() ? t('today') : h.due} {h.time && `· ${formatTime(h.time)}`}</p>
                  </div>
                  <button onClick={() => remove('tasks', h.id)} aria-label={t('delete')} className="p-2 text-red-600"><Trash2 size={18} /></button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="font-display text-xl font-extrabold mb-3">🗓️ {t('kids_studyTime')}</h2>
          {study.length === 0 ? <EmptyState emoji="📖" text={t('nothingYet')} /> : (
            <ol className="relative border-l-4 border-teal-200 dark:border-slate-600 ml-3 space-y-4">
              {study.map((s) => (
                <li key={s.id} className="ml-5">
                  <span className="absolute -left-[11px] mt-1.5 h-4 w-4 rounded-full bg-teal-500" aria-hidden />
                  <p className="text-sm font-bold text-teal-700 dark:text-teal-300">{s.time && formatTime(s.time)}</p>
                  <div className="flex items-center gap-2">
                    <p className={cx('font-bold flex-1', s.done && 'line-through opacity-60')}><span className={cx('rounded-full px-2 py-0.5 text-xs font-bold mr-2', SUBJECT_COLORS[s.subject || 'Other'])}>{s.subject}</span>{s.title}</p>
                    <Button size="sm" variant={s.done ? 'soft' : 'secondary'} onClick={() => toggle(s.id)}>{s.done ? '✓' : t('done')}</Button>
                    <button onClick={() => remove('tasks', s.id)} aria-label={t('delete')} className="p-2 text-red-600"><Trash2 size={16} /></button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
