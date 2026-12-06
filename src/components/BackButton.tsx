import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, House } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as NativeApp } from '@capacitor/app';
import { useT } from '../i18n';
import { cx } from '../lib/util';

/** True when this tab has an earlier in-app page to return to (React Router stores the index in history.state). */
const hasInAppHistory = () => ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;

/** Go to the previous page the user visited; with no in-app history (fresh load / deep link) go to the dashboard. */
export function useGoBack() {
  const nav = useNavigate();
  return useCallback(() => {
    if (hasInAppHistory()) nav(-1);
    else nav('/dashboard', { replace: true });
  }, [nav]);
}

export function BackButton({ className }: { className?: string }) {
  const { t } = useT();
  const loc = useLocation();
  const goBack = useGoBack();
  if (loc.pathname === '/dashboard' && !hasInAppHistory()) return null;
  return (
    <button
      type="button"
      onClick={goBack}
      aria-label={t('back')}
      title={t('back')}
      className={cx('flex items-center gap-1 rounded-full bg-white dark:bg-slate-800 border-2 border-teal-200 dark:border-slate-600 text-teal-800 dark:text-teal-100 px-2.5 sm:px-3 py-2 font-bold min-h-[44px] focus-visible:ring-4 focus-visible:ring-teal-300', className)}
    >
      <ArrowLeft size={20} aria-hidden /> <span className="hidden sm:inline">{t('back')}</span>
    </button>
  );
}

/** Android hardware/gesture back: close an open dialog first, then go to the previous page, else leave the app. */
export function NativeBackHandler() {
  const nav = useNavigate();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = NativeApp.addListener('backButton', () => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      } else if (hasInAppHistory()) {
        nav(-1);
      } else {
        NativeApp.minimizeApp().catch(() => NativeApp.exitApp());
      }
    });
    return () => { handle.then((h) => h.remove()); };
  }, [nav]);
  return null;
}

/** Go straight to the active profile's home dashboard. Hidden when already there. */
export function HomeButton({ className }: { className?: string }) {
  const { t } = useT();
  const loc = useLocation();
  const nav = useNavigate();
  if (loc.pathname === '/dashboard') return null;
  return (
    <button
      type="button"
      onClick={() => nav('/dashboard')}
      aria-label={t('nav_home')}
      title={t('nav_home')}
      className={cx('flex items-center gap-1 rounded-full bg-white dark:bg-slate-800 border-2 border-teal-200 dark:border-slate-600 text-teal-800 dark:text-teal-100 px-2.5 sm:px-3 py-2 font-bold min-h-[44px] focus-visible:ring-4 focus-visible:ring-teal-300', className)}
    >
      <House size={20} aria-hidden /> <span className="hidden sm:inline">{t('nav_home')}</span>
    </button>
  );
}
