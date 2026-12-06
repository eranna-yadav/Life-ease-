import { useEffect, useRef, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from 'react';
import { X, FlaskConical } from 'lucide-react';
import { cx } from '../lib/util';
import { useT } from '../i18n';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[.98] touch-target',
        size === 'sm' && 'px-3 py-1.5 text-sm min-h-[36px]',
        size === 'md' && 'px-4 py-2.5 min-h-[44px]',
        size === 'lg' && 'px-6 py-3.5 text-lg min-h-[54px]',
        size === 'xl' && 'px-7 py-5 text-xl min-h-[68px]',
        variant === 'primary' && 'bg-teal-600 text-white hover:bg-teal-700 shadow-soft',
        variant === 'secondary' && 'bg-white text-teal-800 border-2 border-teal-200 hover:border-teal-400 dark:bg-slate-800 dark:text-teal-100 dark:border-slate-600',
        variant === 'soft' && 'bg-mint-100 text-teal-900 hover:bg-mint-200 dark:bg-teal-900/40 dark:text-teal-100',
        variant === 'ghost' && 'text-teal-800 hover:bg-teal-50 dark:text-teal-100 dark:hover:bg-slate-800',
        variant === 'danger' && 'bg-red-600 text-white hover:bg-red-700 shadow-soft',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Card({ children, className, as: As = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article'; [k: string]: unknown }) {
  return (
    <As {...rest} className={cx('rounded-3xl bg-white/90 dark:bg-slate-800/90 border border-teal-100/70 dark:border-slate-700 shadow-soft p-5 animate-pop', className)}>
      {children}
    </As>
  );
}

export function PageHeader({ title, subtitle, icon, actions }: { title: string; subtitle?: string; icon?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center gap-4 justify-between">
      <div className="flex items-center gap-3">
        {icon && <div className="text-4xl leading-none" aria-hidden>{icon}</div>}
        <div>
          <h1 className="font-display text-3xl font-extrabold text-ink-900 dark:text-white">{title}</h1>
          {subtitle && <p className="text-ink-500 dark:text-slate-300 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block font-bold text-ink-700 dark:text-slate-200 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-sm text-ink-500 dark:text-slate-400 mt-1">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'w-full rounded-2xl border-2 border-teal-100 bg-white px-4 py-2.5 text-ink-900 placeholder:text-ink-500/60 focus:border-teal-400 focus:outline-none focus:ring-4 focus:ring-teal-100 dark:bg-slate-900 dark:border-slate-600 dark:text-white dark:focus:ring-teal-900 min-h-[44px]';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputCls, props.className)} />;
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
      <span>
        <span className="block font-bold text-ink-900 dark:text-white">{label}</span>
        {description && <span className="block text-sm text-ink-500 dark:text-slate-400">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx('relative h-8 w-14 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300', checked ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600')}
      >
        <span className={cx('absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all', checked ? 'left-7' : 'left-1')} />
      </button>
    </label>
  );
}

export function Modal({ open, onClose, title, children, wide, tone }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; tone?: 'danger' }) {
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useT();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button, input, select, textarea, [href]')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink-900/50 backdrop-blur-sm p-0 sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={cx('w-full max-h-[92vh] overflow-y-auto rounded-t-4xl sm:rounded-4xl bg-cream-50 dark:bg-slate-900 p-6 shadow-2xl animate-pop', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg', tone === 'danger' && 'border-4 border-red-500')}>
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 className="font-display text-2xl font-extrabold text-ink-900 dark:text-white">{title}</h2>
          <button onClick={onClose} aria-label={t('close')} className="rounded-full p-2 hover:bg-teal-50 dark:hover:bg-slate-800 focus-visible:ring-4 focus-visible:ring-teal-300">
            <X />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function SimulatedBadge({ text }: { text?: string }) {
  const { t } = useT();
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 text-xs font-bold dark:bg-amber-900/40 dark:text-amber-100">
      <FlaskConical size={14} aria-hidden /> {text || t('simulated')}
    </span>
  );
}

export function Notice({ children, tone = 'info', icon }: { children: ReactNode; tone?: 'info' | 'warn' | 'safety' | 'success'; icon?: ReactNode }) {
  return (
    <div
      role={tone === 'warn' ? 'alert' : 'note'}
      className={cx(
        'flex gap-3 rounded-2xl p-3.5 text-sm border',
        tone === 'info' && 'bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-900/30 dark:text-sky-100 dark:border-sky-800',
        tone === 'warn' && 'bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100',
        tone === 'safety' && 'bg-mint-50 border-mint-300 text-teal-900 dark:bg-teal-900/30 dark:text-teal-100',
        tone === 'success' && 'bg-green-50 border-green-300 text-green-900 dark:bg-green-900/30 dark:text-green-100',
      )}
    >
      {icon && <span className="shrink-0 mt-0.5" aria-hidden>{icon}</span>}
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({ emoji, text, action }: { emoji: string; text: string; action?: ReactNode }) {
  return (
    <div className="text-center py-10">
      <div className="text-6xl mb-3 animate-floaty" aria-hidden>{emoji}</div>
      <p className="text-ink-500 dark:text-slate-300 mb-4">{text}</p>
      {action}
    </div>
  );
}

export function ProgressRing({ value, size = 120, stroke = 12, label, color = '#07c4b0' }: { value: number; size?: number; stroke?: number; label?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(pct * 100)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" className="text-teal-100 dark:text-slate-700" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{label ?? <span className="font-display text-2xl font-extrabold">{Math.round(pct * 100)}%</span>}</div>
    </div>
  );
}

export function Select({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onCancel, danger }: { open: boolean; title: string; body?: ReactNode; confirmLabel: string; onConfirm: () => void; onCancel: () => void; danger?: boolean }) {
  const { t } = useT();
  return (
    <Modal open={open} onClose={onCancel} title={title} tone={danger ? 'danger' : undefined}>
      {body && <div className="mb-6 text-lg text-ink-700 dark:text-slate-200">{body}</div>}
      <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
        <Button variant="secondary" size="lg" onClick={onCancel}>{t('cancel')}</Button>
        <Button variant={danger ? 'danger' : 'primary'} size="lg" onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
