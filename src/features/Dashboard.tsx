import { Link } from 'react-router-dom';
import { Settings, AlarmClock } from 'lucide-react';
import { useActiveProfile } from '../store/store';
import { useT } from '../i18n';
import KidsDashboard from './kids/KidsDashboard';
import ElderlyDashboard from './elderly/ElderlyDashboard';
import FamilyDashboard from './family/FamilyDashboard';
import { TitleBadge } from './profile/ProfilePage';

/** Home page: the person's title, quick links to Profile and App settings, then their mode's dashboard. */
export default function Dashboard() {
  const p = useActiveProfile();
  const { t } = useT();
  const body = p?.mode === 'kids' ? <KidsDashboard /> : p?.mode === 'elderly' ? <ElderlyDashboard /> : <FamilyDashboard />;
  const chip = 'inline-flex items-center gap-2 rounded-full border-2 border-teal-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 font-bold text-teal-800 dark:text-teal-100 min-h-[44px] hover:bg-teal-50 dark:hover:bg-slate-700 focus-visible:ring-4 focus-visible:ring-teal-300';
  return (
    <>
      {p && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Link to="/profile" aria-label={t('nav_profile')}><TitleBadge profile={p} /></Link>
          <div className="ml-auto flex flex-wrap justify-end gap-2">
            <Link to="/profile" className={chip}><span aria-hidden>{p.avatar}</span> {t('nav_profile')}</Link>
            <Link to="/alarms" className={chip}><AlarmClock size={18} aria-hidden /> {t('nav_alarms')}</Link>
            <Link to="/settings" className={chip}><Settings size={18} aria-hidden /> {t('settings_open')}</Link>
          </div>
        </div>
      )}
      {body}
    </>
  );
}
