import { useEffect, useMemo, useState } from 'react';
import { useActiveProfile } from '../../store/store';
import { useT, speechLang } from '../../i18n';
import { Button, Card, PageHeader } from '../../components/ui';
import { logActivity } from '../../lib/activity';
import { speak } from '../../lib/voice';
import { cx } from '../../lib/util';
import { toast } from '../../components/Toast';

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

export default function Games() {
  const { t } = useT();
  const [game, setGame] = useState<'count' | 'healthy' | 'memory'>('count');
  return (
    <div>
      <PageHeader icon="🎮" title={t('kids_games')} subtitle="Short, screen-friendly learning games (2–3 minutes)." />
      <div className="flex flex-wrap gap-2 mb-5" role="tablist">
        {([['count', '🔢 Count & learn'], ['healthy', '🥕 Healthy or treat?'], ['memory', '🧠 Memory match']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={game === k} onClick={() => setGame(k)} className={cx('rounded-full px-5 py-2.5 font-extrabold min-h-[48px]', game === k ? 'bg-pink-500 text-white' : 'bg-pink-50 text-pink-900 dark:bg-slate-800 dark:text-pink-100')}>{l}</button>
        ))}
      </div>
      {game === 'count' && <CountGame />}
      {game === 'healthy' && <HealthyGame />}
      {game === 'memory' && <MemoryGame />}
    </div>
  );
}

function useWin(name: string) {
  const profile = useActiveProfile()!;
  const { t, lang } = useT();
  return () => { logActivity(profile.id, 'game_played', name); toast.success(`⭐ ${t('kids_wellDone')}`); speak(t('kids_wellDone'), speechLang(lang)); };
}

function CountGame() {
  const items = ['🍎', '🍌', '🥕', '⭐', '🐟', '🌸'];
  const mk = () => ({ item: items[Math.floor(Math.random() * items.length)], n: 1 + Math.floor(Math.random() * 9) });
  const [q, setQ] = useState(mk);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const win = useWin('Count & learn');
  const options = useMemo(() => shuffle([...new Set([q.n, Math.max(1, q.n - 1), q.n + 1, Math.min(10, q.n + 2)])]), [q]);
  return (
    <Card className="text-center">
      <p className="font-display text-2xl font-extrabold mb-4">How many? · Score {score}</p>
      <div className="flex flex-wrap justify-center gap-3 text-5xl min-h-[140px] max-w-md mx-auto" aria-label={`${q.n} items`}>{Array.from({ length: q.n }, (_, i) => <span key={i} className="animate-pop" style={{ animationDelay: `${i * 60}ms` }}>{q.item}</span>)}</div>
      <div className="flex justify-center gap-3 mt-6">
        {options.map((o) => <button key={o} onClick={() => { if (o === q.n) { setScore((s) => s + 1); setWrong(null); if ((score + 1) % 5 === 0) win(); setQ(mk()); } else setWrong(o); }} className={cx('h-20 w-20 rounded-3xl text-3xl font-extrabold', wrong === o ? 'bg-red-200 animate-pulse' : 'bg-yellow-200 hover:bg-yellow-300 text-ink-900')}>{o}</button>)}
      </div>
      {wrong !== null && <p className="mt-3 font-bold text-orange-700">Nice try! Count again slowly 😊</p>}
    </Card>
  );
}

function HealthyGame() {
  const foods = [{ e: '🥕', h: true }, { e: '🍎', h: true }, { e: '🥦', h: true }, { e: '🍌', h: true }, { e: '🥛', h: true }, { e: '🍚', h: true }, { e: '🍬', h: false }, { e: '🍩', h: false }, { e: '🍟', h: false }, { e: '🥤', h: false }, { e: '🍭', h: false }, { e: '🫘', h: true }];
  const [deck, setDeck] = useState(() => shuffle(foods).slice(0, 8));
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('');
  const win = useWin('Healthy or treat');
  const cur = deck[i];
  const answer = (h: boolean) => {
    const ok = h === cur.h;
    if (ok) setScore((s) => s + 1);
    setMsg(ok ? '✅ Correct!' : cur.h ? '💡 That one is healthy every day!' : '💡 That’s a sometimes treat.');
    if (i + 1 >= deck.length) { win(); setI(deck.length); } else setI(i + 1);
  };
  if (i >= deck.length) return <Card className="text-center"><p className="text-7xl">🏆</p><p className="font-display text-3xl font-extrabold">{score}/{deck.length}</p><p className="mt-2">Treats are okay sometimes — healthy food helps you grow strong every day!</p><Button className="mt-4" onClick={() => { setDeck(shuffle(foods).slice(0, 8)); setI(0); setScore(0); setMsg(''); }}>Play again</Button></Card>;
  return (
    <Card className="text-center">
      <p className="font-bold">{i + 1}/{deck.length} · Score {score}</p>
      <p className="text-[8rem] leading-none my-4 animate-pop" key={i}>{cur.e}</p>
      <div className="flex justify-center gap-4">
        <button onClick={() => answer(true)} className="rounded-3xl bg-mint-300 hover:bg-mint-400 px-6 py-4 text-xl font-extrabold text-ink-900 min-h-[64px]">💪 Everyday food</button>
        <button onClick={() => answer(false)} className="rounded-3xl bg-pink-200 hover:bg-pink-300 px-6 py-4 text-xl font-extrabold text-ink-900 min-h-[64px]">🍬 Sometimes treat</button>
      </div>
      <p className="mt-3 font-bold min-h-[1.5rem]" aria-live="polite">{msg}</p>
    </Card>
  );
}

function MemoryGame() {
  const make = () => shuffle(['🐘', '🦚', '🐯', '🐒', '🪷', '🥭'].flatMap((e, k) => [{ id: k * 2, e }, { id: k * 2 + 1, e }]));
  const [cards, setCards] = useState(make);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const win = useWin('Memory match');
  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open.map((id) => cards.find((c) => c.id === id)!);
    const tm = setTimeout(() => { if (a.e === b.e) setFound((f) => [...f, a.e]); setOpen([]); }, 700);
    return () => clearTimeout(tm);
  }, [open, cards]);
  useEffect(() => { if (found.length === 6) win(); }, [found.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card className="text-center">
      <p className="font-bold mb-3">Moves: {moves} · Pairs: {found.length}/6</p>
      <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
        {cards.map((c) => {
          const shown = open.includes(c.id) || found.includes(c.e);
          return <button key={c.id} aria-label={shown ? c.e : 'Hidden card'} disabled={shown || open.length === 2} onClick={() => { setOpen((o) => [...o, c.id]); setMoves((m) => m + (open.length === 1 ? 1 : 0)); }} className={cx('aspect-square rounded-2xl text-4xl font-bold transition', shown ? 'bg-white dark:bg-slate-700 border-2 border-teal-200' : 'bg-gradient-to-br from-teal-400 to-sky-400 text-white')}>{shown ? c.e : '?'}</button>;
        })}
      </div>
      {found.length === 6 && <Button className="mt-4" onClick={() => { setCards(make()); setFound([]); setMoves(0); }}>Play again</Button>}
    </Card>
  );
}
