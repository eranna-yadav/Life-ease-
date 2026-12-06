import { useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, X } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile } from '../../store/store';
import type { Routine, RoutinePeriod, RoutineTask } from '../../store/types';
import { useT, pick } from '../../i18n';
import { Button, Card, Field, Input, Modal, PageHeader, Select, EmptyState } from '../../components/ui';
import { RoutineChecklist } from './RoutineChecklist';
import { GUIDES } from '../../data/guides';
import { uid, hmToMinutes } from '../../lib/util';
import { toast } from '../../components/Toast';
import { MicButton } from '../../components/Voice';

const PERIODS: RoutinePeriod[] = ['morning', 'school', 'study', 'evening', 'bedtime', 'daily', 'custom'];
const PERIOD_ICON: Record<RoutinePeriod, string> = { morning: '🌅', school: '🎒', study: '📚', evening: '🌇', bedtime: '🌙', daily: '🌼', custom: '⭐' };
const TASK_ICONS = ['⏰', '🪥', '🛁', '👕', '🥣', '🧼', '🎒', '🍱', '👟', '📚', '✏️', '💧', '🚶', '🙏', '🍵', '💊', '📞', '🧸', '📖', '😴', '🧹', '🌱', '🎵', '🛋️'];

function RoutineForm({ existing, onDone }: { existing?: Routine; onDone: () => void }) {
  const { t, lang } = useT();
  const profile = useActiveProfile()!;
  const [name, setName] = useState(existing?.name || '');
  const [period, setPeriod] = useState<RoutinePeriod>(existing?.period || 'morning');
  const [tasks, setTasks] = useState<RoutineTask[]>(existing?.tasks || [{ id: uid('t'), title: '', icon: '⏰', time: '07:00' }]);
  const [err, setErr] = useState('');
  const update = (i: number, patch: Partial<RoutineTask>) => setTasks((x) => x.map((tk, j) => (j === i ? { ...tk, ...patch } : tk)));
  const move = (i: number, d: number) => setTasks((x) => { const y = [...x]; const [it] = y.splice(i, 1); y.splice(i + d, 0, it); return y; });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tasks.filter((x) => x.title.trim());
    if (!name.trim() || !clean.length) return setErr(t('required'));
    upsert('routines', { id: existing?.id, profileId: existing?.profileId || profile.id, name: name.trim(), period, icon: PERIOD_ICON[period], tasks: clean, createdBy: existing?.createdBy || profile.id });
    toast.success(t('saved'));
    onDone();
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={t('routine_name')}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Morning routine" /></Field>
        <Field label={t('routine_period')}><Select label={t('routine_period')} value={period} onChange={(v) => setPeriod(v as RoutinePeriod)} options={PERIODS.map((p) => ({ value: p, label: `${PERIOD_ICON[p]} ${t(`period_${p}` as 'period_morning')}` }))} /></Field>
      </div>
      <ol className="space-y-3">
        {tasks.map((tk, i) => (
          <li key={tk.id} className="rounded-2xl border-2 border-teal-100 dark:border-slate-700 p-3 space-y-2">
            <div className="flex gap-2 items-center">
              <span className="font-extrabold text-teal-700 w-6">{i + 1}.</span>
              <select aria-label="Icon" value={tk.icon} onChange={(e) => update(i, { icon: e.target.value })} className="rounded-xl border-2 border-teal-100 dark:bg-slate-900 dark:border-slate-600 text-2xl h-11">
                {TASK_ICONS.map((ic) => <option key={ic}>{ic}</option>)}
              </select>
              <Input aria-label={`${t('title')} ${i + 1}`} value={tk.title} onChange={(e) => update(i, { title: e.target.value })} placeholder={t('routine_addStep')} />
              <MicButton onFinal={(v) => update(i, { title: v })} />
            </div>
            <div className="flex flex-wrap gap-2 items-center pl-8">
              <Input type="time" aria-label={t('time')} value={tk.time || ''} onChange={(e) => update(i, { time: e.target.value })} className="w-36" />
              <select aria-label={t('routine_guide')} value={tk.guideId || ''} onChange={(e) => update(i, { guideId: e.target.value || undefined })} className="rounded-2xl border-2 border-teal-100 dark:bg-slate-900 dark:border-slate-600 px-3 min-h-[44px]">
                <option value="">— {t('routine_guide')} —</option>
                {GUIDES.map((g) => <option key={g.id} value={g.id}>{g.icon} {pick(g.title, lang)}</option>)}
              </select>
              <div className="ml-auto flex">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up" className="p-2 disabled:opacity-30"><ArrowUp size={18} /></button>
                <button type="button" disabled={i === tasks.length - 1} onClick={() => move(i, 1)} aria-label="Move down" className="p-2 disabled:opacity-30"><ArrowDown size={18} /></button>
                <button type="button" onClick={() => setTasks((x) => x.filter((_, j) => j !== i))} aria-label={t('delete')} className="p-2 text-red-600"><X size={18} /></button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <Button type="button" variant="soft" onClick={() => setTasks((x) => [...x, { id: uid('t'), title: '', icon: '⭐', time: x[x.length - 1]?.time }])}><Plus size={18} /> {t('routine_addStep')}</Button>
      {err && <p role="alert" className="text-red-600 font-bold">{err}</p>}
      <Button type="submit" size="lg" className="w-full">{t('save')}</Button>
    </form>
  );
}

export default function Routines() {
  const { t } = useT();
  const routines = useItems('routines');
  const [editing, setEditing] = useState<Routine | 'new' | null>(null);
  const sorted = [...routines].sort((a, b) => hmToMinutes(a.tasks[0]?.time) - hmToMinutes(b.tasks[0]?.time));
  return (
    <div>
      <PageHeader icon="📋" title={t('routine_title')} actions={<Button onClick={() => setEditing('new')}><Plus size={18} /> {t('routine_new')}</Button>} />
      {sorted.length === 0 ? <EmptyState emoji="🌅" text={t('nothingYet')} action={<Button onClick={() => setEditing('new')}>{t('routine_new')}</Button>} /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {sorted.map((r) => (
            <Card key={r.id}>
              <RoutineChecklist routine={r} />
              <div className="flex gap-2 mt-4 justify-end">
                <Button size="sm" variant="ghost" onClick={() => setEditing(r)}><Pencil size={16} /> {t('edit')}</Button>
                <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => { remove('routines', r.id); toast.success(t('deleted')); }}><Trash2 size={16} /> {t('delete')}</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('routine_new') : t('edit')}>
        {editing && <RoutineForm existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
