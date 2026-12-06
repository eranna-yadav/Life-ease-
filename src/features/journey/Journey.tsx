import { useMemo } from 'react';
import { useActiveProfile, useItems } from '../../store/store';
import { useT, speechLang } from '../../i18n';
import { Card, PageHeader, ProgressRing } from '../../components/ui';
import { computeProgress } from '../../lib/activity';
import { cx } from '../../lib/util';

export default function Journey() {
  const { t, lang } = useT();
  const profile = useActiveProfile()!;
  const logs = useItems('activity_logs');
  const moods = useItems('mood_entries');
  const prog = useMemo(() => computeProgress(profile.id), [logs, moods, profile.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const max = Math.max(3, ...prog.week.map((w) => w.count));
  const weekTotal = prog.week.reduce((n, w) => n + w.count, 0);
  const recent = [...logs].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
  const message = prog.today > 0 ? t('enc_2') : t('journey_encourage');

  return (
    <div>
      <PageHeader icon="🌱" title={t('journey_title')} subtitle={message} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[{ v: prog.today, l: t('today'), e: '☀️' }, { v: weekTotal, l: t('journey_week'), e: '📆' }, { v: prog.streak, l: t('journey_streak'), e: '🔥' }].map((x) => (
          <Card key={x.l} className="flex items-center gap-4"><span className="text-4xl" aria-hidden>{x.e}</span><div><p className="font-display text-4xl font-extrabold">{x.v}</p><p className="font-bold text-ink-500 dark:text-slate-400">{x.l}</p></div></Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="font-display text-xl font-extrabold mb-4">{t('journey_week')}</h2>
          <div className="flex items-end gap-3 h-48" role="img" aria-label={prog.week.map((w) => `${w.key}: ${w.count}`).join(', ')}>
            {prog.week.map((w) => (
              <div key={w.key} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <span className="text-xs font-bold">{w.count || ''}</span>
                <div className="w-full rounded-t-xl bg-gradient-to-t from-teal-500 to-mint-300 transition-all" style={{ height: `${(w.count / max) * 100}%`, minHeight: w.count ? 8 : 2 }} />
                <span className="text-xs font-bold text-ink-500 dark:text-slate-400">{new Date(w.key + 'T00:00').toLocaleDateString(speechLang(lang), { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-500 dark:text-slate-400">Your journey is personal — LIFE-EASE never compares you with anyone else.</p>
        </Card>
        <Card>
          <h2 className="font-display text-xl font-extrabold mb-4">🏅 {t('journey_badges')}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {prog.badges.map((b) => (
              <div key={b.id} className={cx('rounded-2xl p-3 text-center border-2', b.earned ? 'border-yellow-300 bg-yellow-50 dark:bg-yellow-900/30' : 'border-dashed border-slate-300 dark:border-slate-600')}>
                {b.earned ? <span className="text-4xl" aria-hidden>{b.emoji}</span> : <ProgressRing value={b.progress} size={52} stroke={6} label={<span className="text-xl grayscale opacity-50" aria-hidden>{b.emoji}</span>} />}
                <p className="text-xs font-extrabold mt-1">{b.title}</p>
                {!b.earned && <p className="text-[10px] text-ink-500">{t('journey_locked')}</p>}
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="mt-6">
        <h2 className="font-display text-xl font-extrabold mb-3">✨ {t('completed')}</h2>
        {recent.length === 0 ? <p className="text-ink-500">{t('journey_encourage')}</p> : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">{recent.map((l) => <li key={l.id} className="rounded-xl bg-mint-50 dark:bg-slate-700 px-3 py-2"><b>{l.title}</b> <span className="text-sm text-ink-500 dark:text-slate-400">· {l.date}</span></li>)}</ul>
        )}
      </Card>
    </div>
  );
}
