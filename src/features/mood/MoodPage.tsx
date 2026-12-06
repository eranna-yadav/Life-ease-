import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useItems, upsert, useActiveProfile } from '../../store/store';
import type { MoodKey } from '../../store/types';
import { useT, speechLang } from '../../i18n';
import { Button, Card, Notice, PageHeader, Toggle, inputCls } from '../../components/ui';
import { MOODS, MOOD_SUPPORT } from '../../data/moods';
import { MicButton, SpeakButton } from '../../components/Voice';
import { CallButton } from '../../components/CallButton';
import { logActivity } from '../../lib/activity';
import { speak } from '../../lib/voice';
import { cx } from '../../lib/util';
import { toast } from '../../components/Toast';
import { useSettings } from '../../store/store';
import { Emoji3D } from '../../components/Emoji3D';

export default function MoodPage() {
  const { t, p, lang } = useT();
  const profile = useActiveProfile()!;
  const settings = useSettings();
  const [params] = useSearchParams();
  const [mood, setMood] = useState<MoodKey | null>((params.get('m') as MoodKey) || null);
  const [note, setNote] = useState('');
  const [share, setShare] = useState(profile.mode !== 'kids' ? false : true);
  const [saved, setSaved] = useState(false);
  const entries = useItems('mood_entries').sort((a, b) => b.createdAt - a.createdAt);
  const contacts = useItems('trusted_contacts').filter((c) => !c.isEmergencyService);
  const sup = mood ? MOOD_SUPPORT[mood] : null;

  const choose = (m: MoodKey) => {
    setMood(m); setSaved(false);
    if (settings.voiceGuidance) speak(p(MOOD_SUPPORT[m].reply), speechLang(lang));
  };
  const save = () => {
    if (!mood) return;
    upsert('mood_entries', { profileId: profile.id, mood, note: note.trim() || undefined, shareWithFamily: share });
    logActivity(profile.id, 'mood_logged', `Mood: ${mood}`);
    setSaved(true); setNote('');
    toast.success(t('saved'));
  };

  return (
    <div>
      <PageHeader icon="💛" title={t('mood_title')} subtitle={t('mood_ask')} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6" role="radiogroup" aria-label={t('mood_ask')}>
        {MOODS.map((m) => (
          <button key={m.key} role="radio" aria-checked={mood === m.key} onClick={() => choose(m.key)} className={cx('rounded-3xl border-4 p-4 text-center transition hover:-translate-y-0.5 min-h-[120px]', m.color, mood === m.key ? 'ring-4 ring-teal-400 scale-[1.03]' : 'border-transparent')}>
            <Emoji3D emoji={m.emoji} size={64} className="mx-auto" />
            <span className="block font-extrabold text-lg mt-1">{t(`mood_${m.key}` as 'mood_happy')}</span>
          </button>
        ))}
      </div>
      {mood && sup && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <div className="flex gap-3 items-start">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-teal-600 text-white font-extrabold shrink-0" aria-hidden>E</span>
              <div className="rounded-3xl rounded-tl-sm bg-mint-50 dark:bg-teal-900/30 p-4 text-lg flex-1">{p(sup.reply)}</div>
              <SpeakButton text={p(sup.reply)} />
            </div>
            <h3 className="font-display text-lg font-extrabold mt-5 mb-2">{t('mood_calmIdeas')}</h3>
            <ul className="space-y-2">{sup.ideas.map((i, k) => <li key={k} className="rounded-2xl bg-cream-100 dark:bg-slate-700 px-4 py-2.5 font-semibold">🌿 {p(i)}</li>)}</ul>
            {(mood === 'worried' || mood === 'stressed' || mood === 'scared') && <BreathingCircle />}
            <Link to={`/ease?q=${encodeURIComponent(t(`mood_${mood}` as 'mood_happy'))}`} className="inline-block mt-4"><Button variant="soft">💬 {t('mood_askEase')}</Button></Link>
          </Card>
          <div className="space-y-6">
            <Card>
              <label className="font-bold block mb-2" htmlFor="moodnote">{t('mood_tell')}</label>
              <div className="flex gap-2">
                <textarea id="moodnote" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
                <MicButton onFinal={(v) => setNote((n) => `${n} ${v}`.trim())} />
              </div>
              <Toggle checked={share} onChange={setShare} label={t('mood_share')} description={profile.mode === 'kids' ? 'Only the feeling is shared with approved family — your words stay on this device.' : undefined} />
              <Button onClick={save} disabled={saved} className="w-full mt-2" size="lg">{saved ? `✓ ${t('saved')}` : t('save')}</Button>
            </Card>
            {sup.reachOut && (
              <Card>
                <p className="font-bold mb-3">🤗 {t('mood_talkTo')}</p>
                <div className="grid gap-2">{contacts.slice(0, 3).map((c) => <CallButton key={c.id} contact={c} />)}</div>
              </Card>
            )}
            <Notice tone="safety">{t('mood_notDiagnosis')} Tele-MANAS (India): 14416 · Emergency: 112.</Notice>
          </div>
        </div>
      )}
      {entries.length > 0 && (
        <Card className="mt-6">
          <h2 className="font-display text-xl font-extrabold mb-3">{t('mood_history')}</h2>
          <ul className="flex flex-wrap gap-3">
            {entries.slice(0, 14).map((e) => (
              <li key={e.id} className="rounded-2xl bg-white dark:bg-slate-700 border border-teal-100 dark:border-slate-600 px-3 py-2 text-center min-w-[84px]" title={e.note}>
                <Emoji3D emoji={MOODS.find((m) => m.key === e.mood)?.emoji || ''} size={36} className="mx-auto block" />
                <span className="text-xs font-bold block">{t(`mood_${e.mood}` as 'mood_happy')}</span>
                <span className="text-[11px] text-ink-500 dark:text-slate-400">{new Date(e.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}{e.shareWithFamily ? ' · 👪' : ''}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function BreathingCircle() {
  const [on, setOn] = useState(false);
  return (
    <div className="mt-5 text-center">
      <Button variant="secondary" onClick={() => setOn((x) => !x)}>{on ? 'Stop' : '🫧 Breathe with me'}</Button>
      {on && (
        <div className="mt-4 grid place-items-center">
          <div className="h-32 w-32 rounded-full bg-gradient-to-br from-mint-300 to-sky-300 grid place-items-center font-bold text-ink-900" style={{ animation: 'breathe 12s ease-in-out infinite' }}>in · hold · out</div>
          <style>{'@keyframes breathe{0%,100%{transform:scale(.7)}33%{transform:scale(1.1)}50%{transform:scale(1.1)}}'}</style>
        </div>
      )}
    </div>
  );
}
