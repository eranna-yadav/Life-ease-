import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, MapPin, Pencil } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile } from '../../store/store';
import type { Appointment } from '../../store/types';
import { useT, speechLang } from '../../i18n';
import { Button, Card, Field, Input, Modal, PageHeader, EmptyState } from '../../components/ui';
import { formatTime, todayKey, pad, cx } from '../../lib/util';
import { toast } from '../../components/Toast';

function AppointmentForm({ existing, date, onDone }: { existing?: Appointment; date: string; onDone: () => void }) {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const [f, setF] = useState({ title: existing?.title || '', date: existing?.date || date, time: existing?.time || '10:00', location: existing?.location || '', withWhom: existing?.withWhom || '', notes: existing?.notes || '' });
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!f.title.trim()) return toast.error(t('required')); upsert('appointments', { id: existing?.id, profileId: existing?.profileId || profile.id, ...f }); toast.success(t('saved')); onDone(); }}>
      <Field label={t('title')}><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Eye check-up" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('cal_date')}><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label={t('time')}><Input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
      </div>
      <Field label={t('cal_location')}><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
      <Field label={t('cal_with')}><Input value={f.withWhom} onChange={(e) => setF({ ...f, withWhom: e.target.value })} /></Field>
      <Field label={t('notes')}><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      <Button type="submit" size="lg" className="w-full">{t('save')}</Button>
    </form>
  );
}

export default function CalendarPage() {
  const { t, lang } = useT();
  const appts = useItems('appointments');
  const reminders = useItems('reminders');
  const [month, setMonth] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [selected, setSelected] = useState(todayKey());
  const [editing, setEditing] = useState<Appointment | 'new' | null>(null);
  const days = useMemo(() => {
    const first = new Date(month);
    const start = first.getDay();
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return [...Array(start).fill(null), ...Array.from({ length: count }, (_, i) => `${first.getFullYear()}-${pad(first.getMonth() + 1)}-${pad(i + 1)}`)];
  }, [month]);
  const byDate = useMemo(() => { const m: Record<string, Appointment[]> = {}; appts.forEach((a) => (m[a.date] ||= []).push(a)); return m; }, [appts]);
  const dayAppts = (byDate[selected] || []).sort((a, b) => a.time.localeCompare(b.time));
  const dayRem = reminders.filter((r) => r.enabled && r.days.includes(new Date(selected + 'T00:00').getDay())).sort((a, b) => a.time.localeCompare(b.time));
  const upcoming = appts.filter((a) => a.date >= todayKey()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5);

  return (
    <div>
      <PageHeader icon="📅" title={t('cal_title')} actions={<Button onClick={() => setEditing('new')}><Plus size={18} /> {t('cal_new')}</Button>} />
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} aria-label="Previous month" className="p-2 rounded-full hover:bg-teal-50 dark:hover:bg-slate-700"><ChevronLeft /></button>
            <h2 className="font-display text-xl font-extrabold">{month.toLocaleDateString(speechLang(lang), { month: 'long', year: 'numeric' })}</h2>
            <button onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} aria-label="Next month" className="p-2 rounded-full hover:bg-teal-50 dark:hover:bg-slate-700"><ChevronRight /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-ink-500 mb-1">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d}>{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-1" role="grid">
            {days.map((d, i) => d ? (
              <button key={d} onClick={() => setSelected(d)} aria-pressed={selected === d} aria-label={`${d}${byDate[d] ? `, ${byDate[d].length} appointments` : ''}`} className={cx('aspect-square rounded-2xl font-bold relative', selected === d ? 'bg-teal-600 text-white' : d === todayKey() ? 'bg-mint-100 dark:bg-teal-900/40' : 'hover:bg-teal-50 dark:hover:bg-slate-700')}>
                {Number(d.slice(-2))}
                {byDate[d] && <span className={cx('absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full', selected === d ? 'bg-white' : 'bg-orange-500')} />}
              </button>
            ) : <span key={`e${i}`} />)}
          </div>
        </Card>
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <h2 className="font-display text-xl font-extrabold mb-3">{new Date(selected + 'T00:00').toLocaleDateString(speechLang(lang), { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            {dayAppts.length === 0 && dayRem.length === 0 && <p className="text-ink-500">{t('nothingYet')}</p>}
            <ul className="space-y-2">
              {dayAppts.map((a) => (
                <li key={a.id} className="rounded-2xl bg-purple-50 dark:bg-purple-900/30 p-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-1"><p className="font-extrabold">📅 {formatTime(a.time)} · {a.title}</p>{a.withWhom && <p className="text-sm">{a.withWhom}</p>}{a.location && <p className="text-sm flex items-center gap-1"><MapPin size={14} />{a.location}</p>}{a.notes && <p className="text-sm italic">{a.notes}</p>}</div>
                    <button aria-label={t('edit')} onClick={() => setEditing(a)} className="p-2"><Pencil size={16} /></button>
                    <button aria-label={t('delete')} onClick={() => { remove('appointments', a.id); toast.success(t('deleted')); }} className="p-2 text-red-600"><Trash2 size={16} /></button>
                  </div>
                </li>
              ))}
              {dayRem.map((r) => <li key={r.id} className="rounded-2xl bg-sky-50 dark:bg-slate-700 px-3 py-2 text-sm">🔔 {formatTime(r.time)} · {r.title}</li>)}
            </ul>
          </Card>
          <Card>
            <h2 className="font-display text-xl font-extrabold mb-3">{t('cal_upcoming')}</h2>
            {upcoming.length === 0 ? <EmptyState emoji="🗓️" text={t('nothingYet')} /> : <ul className="space-y-2">{upcoming.map((a) => <li key={a.id}><button className="text-left w-full rounded-xl hover:bg-teal-50 dark:hover:bg-slate-700 p-2" onClick={() => setSelected(a.date)}><b>{a.title}</b><br /><span className="text-sm text-ink-500 dark:text-slate-400">{a.date} · {formatTime(a.time)}</span></button></li>)}</ul>}
          </Card>
        </div>
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('cal_new') : t('edit')}>
        {editing && <AppointmentForm existing={editing === 'new' ? undefined : editing} date={selected} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
