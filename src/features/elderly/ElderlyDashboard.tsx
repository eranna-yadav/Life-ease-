import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Pill, Search, Bot, Smile, House, Lightbulb, NotebookPen, CalendarDays, Check } from 'lucide-react';
import { useActiveProfile, useItems, useSettings } from '../../store/store';
import { useT, speechLang } from '../../i18n';
import { Card, Notice } from '../../components/ui';
import { RoutineChecklist } from '../routines/RoutineChecklist';
import { logActivity, undoActivity } from '../../lib/activity';
import { MicButton, SpeakButton } from '../../components/Voice';
import { CallButton } from '../../components/CallButton';
import { routeForSpeech } from '../../lib/offlineEase';
import { formatTime, hmToMinutes, nowHM, todayKey, cx } from '../../lib/util';
import { dishById } from '../../data/foods';
import { greetingKey } from '../kids/KidsDashboard';
import { toast } from '../../components/Toast';
import { speak } from '../../lib/voice';
import type { MealSlot } from '../../store/types';
import { MedPhotoThumb } from '../../components/MedicinePhoto';

export default function ElderlyDashboard() {
  const { t, lang, p } = useT();
  const nav = useNavigate();
  const profile = useActiveProfile()!;
  const settings = useSettings();
  const reminders = useItems('reminders');
  const logs = useItems('activity_logs');
  const routines = useItems('routines');
  const contacts = useItems('trusted_contacts');
  const appts = useItems('appointments');
  const food = useItems('food_preferences')[0];
  const [now, setNow] = useState(new Date());
  const [heard, setHeard] = useState('');
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);

  const day = now.getDay();
  const meds = reminders.filter((r) => r.kind === 'medicine' && r.enabled && r.days.includes(day)).sort((a, b) => hmToMinutes(a.time) - hmToMinutes(b.time));
  const takenSet = new Set(logs.filter((l) => l.date === todayKey()).map((l) => l.refId));
  const upcoming = useMemo(() => {
    const nm = hmToMinutes(nowHM(now));
    const items = [
      ...reminders.filter((r) => r.enabled && r.days.includes(day) && hmToMinutes(r.time) >= nm).map((r) => ({ id: r.id, icon: r.kind === 'medicine' ? '💊' : r.kind === 'water' ? '💧' : r.kind === 'meal' ? '🍽️' : '🔔', title: r.title, when: formatTime(r.time), sort: `${todayKey()} ${r.time}` })),
      ...appts.filter((a) => a.date >= todayKey()).map((a) => ({ id: a.id, icon: '📅', title: a.title, when: `${a.date === todayKey() ? t('today') : new Date(a.date).toLocaleDateString(speechLang(lang), { weekday: 'short', day: 'numeric', month: 'short' })} · ${formatTime(a.time)}`, sort: `${a.date} ${a.time}` })),
    ];
    return items.sort((a, b) => a.sort.localeCompare(b.sort)).slice(0, 3);
  }, [reminders, appts, now, day, lang, t]);
  const meals = food?.plan[String(day)] || {};

  const onVoice = (txt: string) => {
    setHeard(txt);
    const r = routeForSpeech(txt);
    if (r) nav(r); else nav(`/ease?q=${encodeURIComponent(txt)}`);
  };

  const tiles = [
    { to: '/belongings', icon: Search, label: t('elderly_whereKept'), cls: 'bg-cream-200 text-ink-900' },
    { to: '/ease', icon: Bot, label: t('nav_ai'), cls: 'bg-mint-200 text-ink-900' },
    { to: '/mood', icon: Smile, label: t('nav_mood'), cls: 'bg-yellow-100 text-ink-900' },
    { to: '/calendar', icon: CalendarDays, label: t('nav_calendar'), cls: 'bg-sky-200 text-ink-900' },
    { to: '/safety#safe-home', icon: House, label: t('sah_title'), cls: 'bg-teal-100 text-ink-900' },
    { to: '/smart-home', icon: Lightbulb, label: t('nav_smarthome'), cls: 'bg-orange-100 text-ink-900' },
    { to: '/notes', icon: NotebookPen, label: t('nav_notes'), cls: 'bg-purple-100 text-ink-900' },
  ];

  return (
    <div className="space-y-6 text-lg">
      <section className="rounded-4xl bg-gradient-to-br from-mint-100 via-white to-sky-100 dark:from-slate-800 dark:via-slate-800 dark:to-slate-700 border-2 border-teal-100 dark:border-slate-700 p-6 sm:p-8 shadow-soft flex flex-wrap items-center gap-6">
        <div className="flex-1 min-w-[240px]">
          <p className="text-xl font-bold text-teal-800 dark:text-teal-200">{t(greetingKey())}, {profile.name} {profile.avatar}</p>
          <p className="font-display text-5xl sm:text-6xl font-extrabold text-ink-900 dark:text-white mt-1" aria-live="off">{now.toLocaleTimeString(speechLang(lang), { hour: 'numeric', minute: '2-digit' })}</p>
          <p className="text-xl text-ink-700 dark:text-slate-300">{now.toLocaleDateString(speechLang(lang), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="flex flex-col items-center gap-2 max-w-xs text-center">
          <MicButton big onFinal={onVoice} onText={setHeard} />
          <p className="text-base text-ink-700 dark:text-slate-300">{heard ? `“${heard}”` : t('elderly_voiceHelp')}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="font-display text-2xl font-extrabold mb-4 flex items-center gap-2"><Pill className="text-teal-600" /> {t('elderly_medicines')}</h2>
          {meds.length === 0 && <p className="text-ink-500">{t('nothingYet')} <Link className="underline font-bold text-teal-700" to="/reminders">{t('reminder_new')}</Link></p>}
          <ul className="space-y-3">
            {meds.map((m) => {
              const ref = `rem:${m.id}`;
              const taken = takenSet.has(ref);
              return (
                <li key={m.id} className={cx('rounded-3xl border-2 p-4 flex flex-wrap items-center gap-4', taken ? 'border-mint-300 bg-mint-50 dark:bg-teal-900/30' : 'border-teal-100 bg-white dark:bg-slate-800 dark:border-slate-600')}>
                  <MedPhotoThumb photos={m.photos} title={m.title} detail={[formatTime(m.time), m.dose].filter(Boolean).join(' · ')} size={84} />
                  <div className="flex-1 min-w-[160px]">
                    <p className="text-xl font-extrabold">{formatTime(m.time)} · {m.title}</p>
                    {m.dose && <p className="text-ink-700 dark:text-slate-300">{m.dose}</p>}
                    {m.verifiedBy && <p className="text-sm text-ink-500 dark:text-slate-400">✔ {m.verifiedBy}</p>}
                  </div>
                  <SpeakButton text={`${formatTime(m.time)}. ${m.title}. ${m.dose || ''}`} size={26} />
                  <button onClick={() => { if (taken) undoActivity(profile.id, ref); else { logActivity(profile.id, 'reminder_done', m.title, ref); toast.success(`${t('elderly_taken')} ✓`); if (settings.voiceGuidance) speak(t('enc_2'), speechLang(lang)); } }} aria-pressed={taken} className={cx('rounded-2xl px-5 py-3 font-extrabold min-h-[56px] inline-flex items-center gap-2', taken ? 'bg-teal-600 text-white' : 'bg-white border-2 border-teal-400 text-teal-800 dark:bg-slate-900 dark:text-teal-100')}>
                    <Check /> {taken ? t('elderly_taken') : t('elderly_takenMark')}
                  </button>
                </li>
              );
            })}
          </ul>
          <Notice tone="safety">{t('elderly_medDisclaimer')}</Notice>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-2xl font-extrabold mb-3">⏭️ {t('elderly_upcoming')}</h2>
            <ul className="space-y-2">
              {upcoming.map((u) => (
                <li key={u.id} className="flex items-center gap-3 rounded-2xl bg-sky-50 dark:bg-slate-700 p-3"><span className="text-3xl" aria-hidden>{u.icon}</span><span className="flex-1"><span className="block font-extrabold">{u.title}</span><span className="text-base text-ink-500 dark:text-slate-300">{u.when}</span></span></li>
              ))}
              {upcoming.length === 0 && <li className="text-ink-500">{t('nothingYet')}</li>}
            </ul>
          </Card>
          <Card>
            <h2 className="font-display text-2xl font-extrabold mb-3">📞 {t('elderly_callFamily')}</h2>
            <div className="grid gap-3">{contacts.slice(0, 3).map((c) => <CallButton key={c.id} contact={c} big />)}</div>
            {contacts.length === 0 && <Link className="underline font-bold text-teal-700" to="/contacts">{t('contacts_add')}</Link>}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {tiles.map((x) => (
          <Link key={x.to} to={x.to} className={cx('rounded-3xl p-5 min-h-[130px] flex flex-col justify-between shadow-soft border-2 border-white/60 hover:-translate-y-0.5 transition dark:border-slate-600', x.cls)}>
            <x.icon size={40} aria-hidden />
            <span className="font-display text-xl font-extrabold leading-tight">{x.label}</span>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="font-display text-2xl font-extrabold mb-3">🍽️ {t('elderly_meals')}</h2>
          <ul className="space-y-2">
            {(['breakfast', 'lunch', 'snack', 'dinner'] as MealSlot[]).map((slot) => {
              const d = dishById(meals[slot]);
              return (
                <li key={slot} className="flex items-center gap-3 rounded-2xl bg-cream-100 dark:bg-slate-700 p-3">
                  <span className="text-3xl" aria-hidden>{d?.emoji || '➕'}</span>
                  <span className="flex-1"><span className="block text-sm font-bold text-ink-500 dark:text-slate-300">{t(`food_${slot}` as 'food_lunch')}</span><span className="font-extrabold">{d ? p(d.name) : '—'}</span></span>
                </li>
              );
            })}
          </ul>
          <Link to="/food" className="inline-block mt-3 font-bold text-teal-700 dark:text-teal-300 underline">{t('nav_food')} →</Link>
        </Card>
        <Card>
          <h2 className="font-display text-2xl font-extrabold mb-3">{t('elderly_activities')}</h2>
          {routines[0] ? <RoutineChecklist routine={routines[0]} big /> : <Link to="/routines" className="underline font-bold">{t('routine_new')}</Link>}
        </Card>
      </div>
    </div>
  );
}
