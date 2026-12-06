import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { cx } from '../lib/util';

type ToastT = { id: number; text: string; tone: 'success' | 'error' | 'info' };
let push: (t: Omit<ToastT, 'id'>) => void = () => {};
export const toast = {
  success: (text: string) => push({ text, tone: 'success' }),
  error: (text: string) => push({ text, tone: 'error' }),
  info: (text: string) => push({ text, tone: 'info' }),
};

export function ToastHost() {
  const [items, setItems] = useState<ToastT[]>([]);
  useEffect(() => {
    push = (t) => {
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { ...t, id }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), t.tone === 'error' ? 7000 : 3800);
    };
  }, []);
  return (
    <div aria-live="polite" className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-[min(92vw,480px)]">
      {items.map((i) => (
        <div key={i.id} role={i.tone === 'error' ? 'alert' : 'status'} className={cx('flex items-start gap-3 rounded-2xl px-4 py-3 shadow-xl font-semibold animate-pop', i.tone === 'success' && 'bg-teal-700 text-white', i.tone === 'error' && 'bg-red-700 text-white', i.tone === 'info' && 'bg-ink-900 text-white')}>
          {i.tone === 'success' ? <CheckCircle2 className="shrink-0" /> : i.tone === 'error' ? <AlertTriangle className="shrink-0" /> : <Info className="shrink-0" />}
          <span>{i.text}</span>
        </div>
      ))}
    </div>
  );
}
