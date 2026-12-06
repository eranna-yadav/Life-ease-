import { useState } from 'react';
import { Phone } from 'lucide-react';
import type { TrustedContact } from '../store/types';
import { ConfirmDialog } from './ui';
import { useT } from '../i18n';
import { toast } from './Toast';
import { cx } from '../lib/util';

/** One-tap calling with a confirmation step. Opens the phone dialler via tel:. */
export function CallButton({ contact, big, className }: { contact: TrustedContact; big?: boolean; className?: string }) {
  const { t } = useT();
  const [ask, setAsk] = useState(false);
  return (
    <>
      <button onClick={() => setAsk(true)} className={cx('flex items-center gap-3 rounded-3xl border-2 border-teal-200 bg-white dark:bg-slate-800 dark:border-slate-600 text-left hover:border-teal-400 focus-visible:ring-4 focus-visible:ring-teal-300 w-full', big ? 'p-4 min-h-[84px]' : 'p-3 min-h-[64px]', className)} aria-label={`${t('call')} ${contact.name}`}>
        <span className={cx('grid place-items-center rounded-full text-white shrink-0', contact.isEmergencyService ? 'bg-red-600' : 'bg-teal-600', big ? 'h-14 w-14' : 'h-11 w-11')}><Phone size={big ? 28 : 20} aria-hidden /></span>
        <span className="min-w-0">
          <span className={cx('block font-extrabold truncate', big ? 'text-xl' : '')}>{contact.name}</span>
          <span className="block text-sm text-ink-500 dark:text-slate-400 truncate">{contact.relation}</span>
        </span>
      </button>
      <ConfirmDialog open={ask} title={t('sos_confirmCall', { name: contact.name })} body={contact.phone} confirmLabel={`${t('call')} ${contact.name}`} onCancel={() => setAsk(false)} onConfirm={() => {
        setAsk(false);
        window.location.href = `tel:${contact.phone.replace(/\s/g, '')}`;
        toast.info(t('sos_callOpened', { name: contact.name }));
      }} />
    </>
  );
}
