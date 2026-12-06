import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { GUIDES, guideById } from '../../data/guides';
import { useT, speechLang } from '../../i18n';
import { Button, Card, PageHeader } from '../../components/ui';
import { speak, stopSpeaking } from '../../lib/voice';
import { logActivity } from '../../lib/activity';
import { useActiveProfile, useSettings } from '../../store/store';
import { cx } from '../../lib/util';
import { toast } from '../../components/Toast';

export default function Guides() {
  const { id } = useParams();
  const { t, p } = useT();
  const profile = useActiveProfile()!;
  const guide = guideById(id);
  if (guide) return <GuideViewer key={guide.id} id={guide.id} />;
  const list = [...GUIDES].sort((a, b) => Number(b.audience.includes(profile.mode as 'kids')) - Number(a.audience.includes(profile.mode as 'kids')));
  return (
    <div>
      <PageHeader icon="🧭" title={t('guides_title')} subtitle="Offline · step-by-step · with voice" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((g) => (
          <Link key={g.id} to={`/guides/${g.id}`} className="rounded-3xl bg-white dark:bg-slate-800 border-2 border-teal-100 dark:border-slate-700 p-5 shadow-soft hover:-translate-y-0.5 hover:border-teal-400 transition">
            <span className="text-5xl" aria-hidden>{g.icon}</span>
            <p className="font-display text-xl font-extrabold mt-2">{p(g.title)}</p>
            <p className="text-sm text-ink-500 dark:text-slate-400">{g.steps.length} {t('guides_step').toLowerCase()}s</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

function GuideViewer({ id }: { id: string }) {
  const { t, p, lang } = useT();
  const nav = useNavigate();
  const settings = useSettings();
  const profile = useActiveProfile()!;
  const g = guideById(id)!;
  const [i, setI] = useState(0);
  const [finished, setFinished] = useState(false);
  const step = g.steps[i];
  const say = () => speak(`${t('guides_step')} ${i + 1}. ${p(step.text)}`, speechLang(lang));
  useEffect(() => { if (settings.voiceGuidance) say(); return () => { stopSpeaking(); }; }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') setI((x) => Math.min(g.steps.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [g.steps.length]);

  const finish = () => {
    logActivity(profile.id, 'guide_complete', p(g.title), `guide:${g.id}`);
    setFinished(true);
    toast.success(`🎉 ${t('guides_finished')}`);
    if (settings.voiceGuidance) speak(t('guides_finished'), speechLang(lang));
  };

  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={() => nav('/guides')} className="inline-flex items-center gap-1 font-bold text-teal-700 dark:text-teal-300 mb-3"><ChevronLeft size={18} /> {t('guides_title')}</button>
      <PageHeader icon={g.icon} title={p(g.title)} />
      <div className="flex gap-1.5 mb-4" role="progressbar" aria-valuemin={1} aria-valuemax={g.steps.length} aria-valuenow={i + 1} aria-label={`${t('guides_step')} ${i + 1} ${t('of')} ${g.steps.length}`}>
        {g.steps.map((_, k) => <span key={k} className={cx('h-2.5 flex-1 rounded-full transition', k <= i ? 'bg-teal-500' : 'bg-teal-100 dark:bg-slate-700')} />)}
      </div>
      {finished ? (
        <Card className="text-center py-12">
          <p className="text-8xl animate-floaty" aria-hidden>🏅</p>
          <p className="font-display text-3xl font-extrabold mt-4">{t('guides_finished')}</p>
          <div className="mt-6 flex justify-center gap-3"><Button variant="secondary" onClick={() => { setI(0); setFinished(false); }}>↺</Button><Button onClick={() => nav('/guides')}>{t('done')}</Button></div>
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden" aria-live="polite">
          <div className={cx('grid place-items-center bg-gradient-to-br h-64 sm:h-80 relative', step.bg)}>
            <span className="text-[8rem] sm:text-[10rem] leading-none animate-pop drop-shadow-lg" key={i} aria-hidden>{step.icon}</span>
            <span className="absolute top-4 left-4 grid h-14 w-14 place-items-center rounded-full bg-white/90 font-display text-2xl font-extrabold text-teal-700 shadow">{i + 1}</span>
          </div>
          <div className="p-6">
            <p className="text-sm font-bold text-teal-700 dark:text-teal-300">{t('guides_step')} {i + 1} {t('of')} {g.steps.length}</p>
            <p className="font-display text-2xl sm:text-3xl font-extrabold mt-1">{p(step.text)}</p>
            <div className="mt-6 flex flex-wrap gap-3 justify-between">
              <Button variant="secondary" size="lg" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft /> {t('previous')}</Button>
              <Button variant="soft" size="lg" onClick={say}><Volume2 /> {t('listen')}</Button>
              {i < g.steps.length - 1 ? <Button size="lg" onClick={() => setI(i + 1)}>{t('next')} <ChevronRight /></Button> : <Button size="lg" onClick={finish}>🎉 {t('guides_finish')}</Button>}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
