import { useRef, useState } from 'react';
import { Camera, ImagePlus, X } from 'lucide-react';
import { useT } from '../i18n';
import { useSettings } from '../store/store';
import { compressImage } from '../lib/image';
import { cx } from '../lib/util';
import { Modal } from './ui';
import { toast } from './Toast';

export const MAX_MED_PHOTOS = 2;

/** Form control: take or choose up to 2 photos of a medicine strip / tablet. */
export function MedPhotoPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { t } = useT();
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const cameraOn = useSettings().cameraEnabled;
  const full = value.length >= MAX_MED_PHOTOS;

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const next = [...value];
    for (const f of Array.from(files)) {
      if (next.length >= MAX_MED_PHOTOS) break;
      try {
        next.push(await compressImage(f));
      } catch {
        toast.error(t('med_photo_error'));
      }
    }
    onChange(next);
    setBusy(false);
    if (camRef.current) camRef.current.value = '';
    if (galRef.current) galRef.current.value = '';
  };

  const btn = 'inline-flex items-center gap-2 rounded-2xl border-2 border-teal-300 bg-white dark:bg-slate-800 px-4 py-2 font-bold text-teal-800 dark:text-teal-100 min-h-[48px] disabled:opacity-50 focus-visible:ring-4 focus-visible:ring-teal-300';
  return (
    <fieldset>
      <legend className="font-bold mb-1">📷 {t('med_photo')} <span className="font-normal text-ink-500">({t('optional')})</span></legend>
      <p className="text-sm text-ink-500 dark:text-slate-400 mb-2">{t('med_photo_hint')}</p>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-3">
          {value.map((src, i) => (
            <figure key={i} className="relative">
              <img src={src} alt={`${t('med_photo')} ${i + 1}: ${i === 0 ? t('med_photo_strip') : t('med_photo_tablet')}`} className="h-28 w-28 rounded-2xl object-cover border-2 border-teal-100 dark:border-slate-600" />
              <figcaption className="text-xs font-bold text-center mt-1">{i === 0 ? t('med_photo_strip') : t('med_photo_tablet')}</figcaption>
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`${t('med_photo_remove')} ${i + 1}`} className="absolute -top-2 -right-2 grid h-9 w-9 place-items-center rounded-full bg-red-600 text-white shadow focus-visible:ring-4 focus-visible:ring-red-300">
                <X size={18} />
              </button>
            </figure>
          ))}
        </div>
      )}
      {!full && (
        <div className="flex flex-wrap gap-2">
          {cameraOn && <button type="button" className={btn} disabled={busy} onClick={() => camRef.current?.click()}><Camera size={20} aria-hidden /> {t('med_photo_take')}</button>}
          <button type="button" className={btn} disabled={busy} onClick={() => galRef.current?.click()}><ImagePlus size={20} aria-hidden /> {t('med_photo_choose')}</button>
        </div>
      )}
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void onFiles(e.target.files)} />
      <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void onFiles(e.target.files)} />
      {value.length > 0 && <p className="text-sm text-amber-800 dark:text-amber-200 mt-2">⚠️ {t('med_photo_check')}</p>}
    </fieldset>
  );
}

/** Shows a medicine's photo (or a fallback emoji); tapping opens a large view with all photos. */
export function MedPhotoThumb({ photos, title, detail, size = 64, fallback = '💊', className }: { photos?: string[]; title: string; detail?: string; size?: number; fallback?: string; className?: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  if (!photos?.length) return <span className={cx('leading-none', className)} style={{ fontSize: size * 0.6 }} aria-hidden>{fallback}</span>;
  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true); }} aria-label={`${t('med_photo_view')}: ${title}`} className={cx('shrink-0 rounded-2xl overflow-hidden border-2 border-teal-200 dark:border-slate-600 focus-visible:ring-4 focus-visible:ring-teal-300', className)} style={{ width: size, height: size }}>
        <img src={photos[0]} alt="" className="h-full w-full object-cover" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <div className="space-y-3">
          {detail && <p className="text-xl font-bold">{detail}</p>}
          {photos.map((src, i) => (
            <figure key={i}>
              <img src={src} alt={`${title} – ${i === 0 ? t('med_photo_strip') : t('med_photo_tablet')}`} className="w-full rounded-3xl border-2 border-teal-100 dark:border-slate-600" />
              <figcaption className="text-center font-bold mt-1">{i === 0 ? t('med_photo_strip') : t('med_photo_tablet')}</figcaption>
            </figure>
          ))}
          <p className="text-sm text-ink-500 dark:text-slate-400">{t('med_photo_check')}</p>
        </div>
      </Modal>
    </>
  );
}
