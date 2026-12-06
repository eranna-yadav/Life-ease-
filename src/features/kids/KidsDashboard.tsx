import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Droplets, GraduationCap, Gamepad2, BookOpen, House, Trophy, Plus } from 'lucide-react';
import { useActiveProfile, useItems } from '../../store/store';
import { useT } from '../../i18n';
import { Card, ProgressRing } from '../../components/ui';
import { RoutineChecklist, useDoneSet } from '../routines/RoutineChecklist';
import { computeProgress, logActivity } from '../../lib/activity';
import { MOODS } from '../../data/moods';
import { DISHES, dishAllowed } from '../../data/foods';
import { CallButton } from '../../components/CallButton';
import { SpeakButton } from '../../components/Voice';
import { getNextTask } from '../../lib/easeContext';
import { hmToMinutes, nowHM, todayKey, cx } from '../../lib/util';
import { toast } from '../../components/Toast';

export function greetingKey() {
  const h = new Date().getHours();
  return h < 12 ? 'greet_morning' : h < 17 ? 'greet_afternoon' : 'greet_evening';
}

export default function KidsDashboard() {
  const { t, p } = useT();
  const profile = useActiveProfile()!;
  const routines = useItems('routines');
  const contacts = useItems('trusted_contacts').filter((c) => !c.isEmergencyService);
  const logs = useItems('activity_logs');
  const homework = useItems('tasks').filter((x) => !x.done);
  const food = useItems('food_preferences')[0];
  const done = useDoneSet(profile.id);
  const prog = useMemo(() => computeProgress(profile.id), [logs, profile.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = useMemo(() => getNextTask(profile.id), [logs, routines, profile.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = [...routines].sort((a, b) => hmToMinutes(a.tasks[0]?.time) - hmToMinutes(b.tasks[0]?.time));
  const nowMin = hmToMinutes(nowHM());
  const currentIdx = Math.max(0, sorted.findIndex((r) => r.tasks.some((x) => hmToMinutes(x.time) + 60 >= nowMin)));
  const [tab, setTab] = useState<number | null>(null);
  const active = sorted[tab ?? currentIdx];
  const totalTasks = routines.reduce((n, r) => n + r.tasks.length, 0);
  const doneCount = routines.reduce((n, r) => n + r.tasks.filter((x) => done.has(`${r.id}:${x.id}`)).length, 0);
  const goal = food?.waterGoal || 6;
  const idea = useMemo(() => {
    const pool = DISHES.filter((d) => d.tags.includes('kids') && (!food || dishAllowed(d, food)));
    return pool[new Date().getDate() % Math.max(1, pool.length)];
  }, [food]);

  return (
    <div className="space-y-6">
      <section className="rounded-4xl bg-gradient-to-br from-yellow-200 via-orange-100 to-pink-200 dark:from-indigo-900 dark:via-purple-900 dark:to-pink-900 p-6 sm:p-8 shadow-soft relative overflow-hidden">
        <span className="absolute -right-4 -top-6 text-[9rem] opacity-30 select-none" aria-hidden>{profile.avatar}</span>
        <p className="font-bold text-orange-800 dark:text-orange-200">{t(greetingKey())}, {profile.name}! 👋</p>
        <h1 className="font-display text-4xl font-extrabold text-ink-900 dark:text-white">{t('kids_title')}</h1>
        <div className="mt-5 flex flex-wrap items-center gap-6">
          <ProgressRing value={totalTasks ? doneCount / totalTasks : 0} label={<span><span className="block font-display text-3xl font-extrabold">{doneCount}/{totalTasks}</span><span className="text-xs font-bold">{t('today')}</span></span>} color="#f97316" />
          <div className="flex items-center gap-3 rounded-3xl bg-white/80 dark:bg-slate-900/60 px-5 py-4">
            <Star className="text-yellow-500 fill-yellow-400" size={40} aria-hidden />
            <div><p className="font-display text-3xl font-extrabold">{prog.stars}</p><p className="text-sm font-bold">{t('kids_stars')}</p></div>
          </div>
          {next && (
            <div className="flex-1 min-w-[220px] rounded-3xl bg-white/90 dark:bg-slate-900/60 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wide text-orange-700 dark:text-orange-300">{t('kids_nextUp')}</p>
              <div className="flex items-center gap-2"><p className="font-display text-2xl font-extrabold flex-1">{next.title}</p><SpeakButton text={`${t('kids_nextUp')}: ${next.title}`} /></div>
              {next.guideId && <Link className="text-sm font-bold text-teal-700 underline dark:text-teal-300" to={`/guides/${next.guideId}`}>{t('routine_guide')} →</Link>}
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap gap-2 mb-4" role="tablist">
            {sorted.map((r, i) => (
              <button key={r.id} role="tab" aria-selected={active?.id === r.id} onClick={() => setTab(i)} className={cx('rounded-full px-4 py-2 font-bold min-h-[44px]', active?.id === r.id ? 'bg-orange-500 text-white' : 'bg-orange-50 text-orange-900 dark:bg-slate-700 dark:text-orange-100')}>
                {r.icon} {r.name}
              </button>
            ))}
            <Link to="/routines" className="rounded-full px-4 py-2 font-bold min-h-[44px] bg-teal-50 text-teal-800 dark:bg-slate-700 dark:text-teal-100 inline-flex items-center gap-1"><Plus size={16} />{t('routine_new')}</Link>
          </div>
          {active ? <RoutineChecklist routine={active} big kid /> : <p>{t('nothingYet')}</p>}
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-xl font-extrabold mb-3 flex items-center gap-2"><Droplets className="text-sky-500" /> {t('kids_drinkWater')}</h2>
            <div className="flex flex-wrap gap-2 mb-3" aria-label={`${prog.waterToday} / ${goal} ${t('kids_glasses')}`}>
              {Array.from({ length: goal }, (_, i) => <span key={i} className={cx('text-3xl transition', i < prog.waterToday ? '' : 'grayscale opacity-30')} aria-hidden>🥛</span>)}
            </div>
            <button onClick={() => { logActivity(profile.id, 'water', 'Glass of water'); toast.success(`💧 ${t('kids_wellDone')}`); }} className="w-full rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold py-3 min-h-[52px]">+1 {t('kids_glasses')} ({prog.waterToday}/{goal})</button>
          </Card>
          <Card>
            <h2 className="font-display text-xl font-extrabold mb-3">{t('kids_howDoYouFeel')}</h2>
            <div className="grid grid-cols-4 gap-2">
              {MOODS.map((m) => (
                <Link key={m.key} to={`/mood?m=${m.key}`} className={cx('grid place-items-center rounded-2xl border-2 p-2 text-center', m.color)} aria-label={t(`mood_${m.key}` as 'mood_happy')}>
                  <span className="text-3xl" aria-hidden>{m.emoji}</span>
                  <span className="text-[11px] font-bold">{t(`mood_${m.key}` as 'mood_happy')}</span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { to: '/homework', icon: GraduationCap, label: t('kids_homework'), sub: `${homework.length} ${t('remaining')}`, cls: 'bg-purple-100 text-purple-900 dark:bg-purple-900/40 dark:text-purple-100' },
          { to: '/games', icon: Gamepad2, label: t('kids_games'), sub: '3 games', cls: 'bg-pink-100 text-pink-900 dark:bg-pink-900/40 dark:text-pink-100' },
          { to: '/guides', icon: BookOpen, label: t('nav_guides'), sub: '7 guides', cls: 'bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100' },
          { to: '/safety#safe-home', icon: House, label: t('sah_title'), sub: t('sah_start'), cls: 'bg-mint-100 text-teal-900 dark:bg-teal-900/40 dark:text-teal-100' },
          { to: '/journey', icon: Trophy, label: t('kids_badges'), sub: `${prog.badges.filter((b) => b.earned).length} ${t('journey_badges').toLowerCase()}`, cls: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-100' },
        ].map((x) => (
          <Link key={x.to} to={x.to} className={cx('rounded-3xl p-5 shadow-soft hover:-translate-y-0.5 transition', x.cls)}>
            <x.icon size={32} aria-hidden />
            <p className="font-display text-lg font-extrabold mt-2">{x.label}</p>
            <p className="text-sm font-semibold opacity-80">{x.sub}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {idea && (
          <Card>
            <h2 className="font-display text-xl font-extrabold mb-2">🥗 {t('kids_healthyIdea')}</h2>
            <div className="flex items-center gap-4">
              <span className="text-6xl" aria-hidden>{idea.emoji}</span>
              <div><p className="text-xl font-extrabold">{p(idea.name)}</p><Link to="/food" className="text-teal-700 dark:text-teal-300 font-bold underline">{t('nav_food')} →</Link></div>
            </div>
          </Card>
        )}
        <Card>
          <h2 className="font-display text-xl font-extrabold mb-3">🤗 {t('kids_trustedAdults')}</h2>
          <div className="grid gap-2">
            {contacts.slice(0, 3).map((c) => <CallButton key={c.id} contact={c} />)}
            {contacts.length === 0 && <Link to="/contacts" className="font-bold text-teal-700 underline">{t('contacts_add')}</Link>}
          </div>
        </Card>
      </div>
      <p className="sr-only">{todayKey()}</p>
    </div>
  );
}
