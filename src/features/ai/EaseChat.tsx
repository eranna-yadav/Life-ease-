import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, Cloud, CloudOff, Siren } from 'lucide-react';
import { useActiveProfile, useSettings, updateSettings } from '../../store/store';
import { useT, speechLang } from '../../i18n';
import { Button, Notice, inputCls as inputClsSafe } from '../../components/ui';
import { MicButton, SpeakButton } from '../../components/Voice';
import { askEase, cloudAvailable, type ChatMsg } from '../../lib/ai';
import type { EaseAction } from '../../lib/offlineEase';
import { speak } from '../../lib/voice';
import { openSOS } from '../../components/SOS';
import { cx } from '../../lib/util';
import type { Lang } from '../../store/types';

type Msg = ChatMsg & { actions?: EaseAction[]; source?: 'cloud' | 'offline'; note?: string; safety?: boolean; lang?: Lang };

export default function EaseChat() {
  const { t, lang } = useT();
  const profile = useActiveProfile()!;
  const settings = useSettings();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', content: t('ai_hello') }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const cloud = cloudAvailable();
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);
  useEffect(() => { setMsgs((m) => (m.length === 1 ? [{ role: 'assistant', content: t('ai_hello') }] : m)); }, [t]);

  const send = async (q: string) => {
    const query = q.trim();
    if (!query || busy) return;
    setText('');
    const history = msgs.filter((m) => m.role === 'user' || m.source === 'cloud').map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: 'user', content: query }]);
    setBusy(true);
    try {
      const r = await askEase(history, query, profile, lang);
      setMsgs((m) => [...m, { role: 'assistant', content: r.text, actions: r.actions, source: r.source, note: r.note, safety: r.safety, lang: r.lang }]);
      const setLang = r.actions?.find((a) => a.type === 'setLang') as Extract<EaseAction, { type: 'setLang' }> | undefined;
      if (setLang) updateSettings({ language: setLang.lang });
      if (settings.voiceGuidance) speak(r.text, speechLang(r.lang || setLang?.lang || lang));
      if (r.actions?.some((a) => a.type === 'sos')) openSOS(r.intent === 'self_harm' ? 'talk' : 'emergency');
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', content: `⚠️ ${(e as Error).message}`, source: 'offline' }]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const q = params.get('q');
    if (q) { setParams({}, { replace: true }); void send(q); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] lg:h-[calc(100vh-8rem)] max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-mint-400 to-teal-600 text-white font-display text-2xl font-extrabold shadow-soft" aria-hidden>E</div>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-extrabold">{t('ai_title')}</h1>
          <p className={cx('text-xs font-bold inline-flex items-center gap-1 rounded-full px-2 py-0.5', cloud ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-900')}>
            {cloud ? <Cloud size={12} /> : <CloudOff size={12} />} {cloud ? t('ai_cloud') : t('ai_local')}
          </p>
        </div>
        <button onClick={() => openSOS()} className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-800 px-3 py-2 font-bold text-sm"><Siren size={16} /> SOS</button>
      </div>
      <div className="flex-1 overflow-y-auto rounded-3xl bg-white/70 dark:bg-slate-900/60 border border-teal-100 dark:border-slate-700 p-4 space-y-4" role="log" aria-live="polite" aria-label="Conversation with EASE">
        {msgs.map((m, i) => (
          <div key={i} className={cx('flex gap-2', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cx('max-w-[85%] rounded-3xl px-4 py-3 whitespace-pre-wrap text-[1.05rem]', m.role === 'user' ? 'bg-teal-600 text-white rounded-br-md' : m.safety ? 'bg-red-50 border-2 border-red-300 text-ink-900 rounded-bl-md dark:bg-red-900/30 dark:text-white' : 'bg-mint-50 text-ink-900 dark:bg-slate-800 dark:text-slate-100 rounded-bl-md')}>
              {m.content}
              {m.role === 'assistant' && (
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <SpeakButton text={m.content} size={16} />
                  {m.actions?.filter((a) => a.type !== 'setLang').map((a, k) => a.type === 'navigate'
                    ? <button key={k} onClick={() => nav(a.to)} className="rounded-full bg-white dark:bg-slate-700 border border-teal-200 dark:border-slate-600 px-3 py-1 text-sm font-bold text-teal-800 dark:text-teal-100">→ {a.label}</button>
                    : <button key={k} onClick={() => openSOS()} className="rounded-full bg-red-600 text-white px-3 py-1 text-sm font-bold">SOS</button>)}
                  {m.source && <span className="text-[10px] uppercase tracking-wide text-ink-500 dark:text-slate-400">{m.source === 'cloud' ? 'cloud ai' : 'offline ease'}</span>}
                </div>
              )}
              {m.note && <p className="text-xs mt-1 text-amber-800 dark:text-amber-200">{m.note}</p>}
            </div>
          </div>
        ))}
        {busy && <div className="flex gap-2 items-center text-ink-500"><span className="animate-pulse">●●●</span> {t('ai_thinking')}</div>}
        <div ref={endRef} />
      </div>
      <div className="flex flex-wrap gap-2 my-3">
        {(['ai_suggest1', 'ai_suggest2', 'ai_suggest3', 'ai_suggest4'] as const).map((k) => (
          <button key={k} onClick={() => send(t(k))} className="rounded-full bg-white dark:bg-slate-800 border-2 border-teal-100 dark:border-slate-700 px-3 py-1.5 text-sm font-bold hover:border-teal-400">{t(k)}</button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="flex gap-2 items-center">
        <MicButton onText={setText} onFinal={(v) => void send(v)} />
        <label htmlFor="ease-input" className="sr-only">{t('ai_placeholder')}</label>
        <input id="ease-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('ai_placeholder')} className={inputClsSafe} autoComplete="off" />
        <Button type="submit" disabled={busy || !text.trim()} aria-label={t('send')}><Send size={20} /></Button>
      </form>
      <Notice tone="safety">{t('ai_disclaimer')} {!cloud && ' Cloud AI needs Firebase sign-in, internet and the deployed easeChat function (see Settings).'}</Notice>
    </div>
  );
}
