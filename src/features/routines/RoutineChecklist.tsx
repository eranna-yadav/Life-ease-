import { Link } from 'react-router-dom';
import { Check, BookOpen } from 'lucide-react';
import type { Routine } from '../../store/types';
import { useItems } from '../../store/store';
import { logActivity, undoActivity } from '../../lib/activity';
import { todayKey, formatTime, hmToMinutes, cx } from '../../lib/util';
import { useT, speechLang } from '../../i18n';
import { SpeakButton } from '../../components/Voice';
import { speak } from '../../lib/voice';
import { useSettings } from '../../store/store';
import { toast } from '../../components/Toast';

export function useDoneSet(profileId: string) {
  const logs = useItems('activity_logs', profileId);
  return new Set(logs.filter((l) => l.date === todayKey() && l.type === 'task_complete').map((l) => l.refId));
}

export function RoutineChecklist({ routine, big, kid }: { routine: Routine; big?: boolean; kid?: boolean }) {
  const { t, lang } = useT();
  const settings = useSettings();
  const done = useDoneSet(routine.profileId);
  const tasks = [...routine.tasks].sort((a, b) => hmToMinutes(a.time) - hmToMinutes(b.time));
  const count = tasks.filter((x) => done.has(`${routine.id}:${x.id}`)).length;
  const toggle = (taskId: string, title: string) => {
    const key = `${routine.id}:${taskId}`;
    if (done.has(key)) { undoActivity(routine.profileId, key); return; }
    logActivity(routine.profileId, 'task_complete', title, key);
    const msgs = [t('enc_1'), t('enc_2'), t('enc_3')];
    const m = count + 1 === tasks.length ? t('kids_allDone') : msgs[Math.floor(Math.random() * msgs.length)];
    toast.success(`${kid ? '⭐ ' : ''}${m}`);
    if (settings.voiceGuidance) speak(m, speechLang(lang));
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display text-xl font-extrabold flex items-center gap-2"><span aria-hidden className="text-2xl">{routine.icon}</span>{routine.name}</h3>
        <span className="text-sm font-bold text-teal-700 dark:text-teal-300">{count}/{tasks.length}</span>
      </div>
      <div className="h-2.5 rounded-full bg-teal-100 dark:bg-slate-700 mb-4 overflow-hidden" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={tasks.length} aria-label={routine.name}>
        <div className="h-full bg-gradient-to-r from-mint-400 to-teal-500 transition-all" style={{ width: `${tasks.length ? (count / tasks.length) * 100 : 0}%` }} />
      </div>
      <ul className="space-y-2">
        {tasks.map((task) => {
          const isDone = done.has(`${routine.id}:${task.id}`);
          return (
            <li key={task.id} className={cx('flex items-center gap-3 rounded-2xl border-2 p-2.5 transition', isDone ? 'border-mint-300 bg-mint-50 dark:bg-teal-900/30 dark:border-teal-800' : 'border-teal-100 bg-white dark:bg-slate-800 dark:border-slate-700')}>
              <button onClick={() => toggle(task.id, task.title)} aria-pressed={isDone} aria-label={`${isDone ? t('routine_undo') : t('routine_markDone')}: ${task.title}`} className={cx('grid shrink-0 place-items-center rounded-2xl border-2 transition', big ? 'h-14 w-14' : 'h-11 w-11', isDone ? 'bg-teal-500 border-teal-500 text-white' : 'border-teal-300 text-transparent hover:text-teal-300')}>
                <Check size={big ? 30 : 22} strokeWidth={3} />
              </button>
              <span className={cx('text-3xl', big && 'text-4xl')} aria-hidden>{task.icon}</span>
              <span className="flex-1 min-w-0">
                <span className={cx('block font-bold', big && 'text-xl', isDone && 'line-through opacity-60')}>{task.title}</span>
                {task.time && <span className="block text-sm text-ink-500 dark:text-slate-400">{formatTime(task.time)}</span>}
              </span>
              {task.guideId && (
                <Link to={`/guides/${task.guideId}`} className="inline-flex items-center gap-1 rounded-full bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100 px-3 py-1.5 text-sm font-bold min-h-[40px]" aria-label={`${t('routine_guide')}: ${task.title}`}>
                  <BookOpen size={16} /> <span className="hidden sm:inline">{t('routine_guide')}</span>
                </Link>
              )}
              <SpeakButton text={task.title} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
