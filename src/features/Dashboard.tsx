import { useActiveProfile } from '../store/store';
import KidsDashboard from './kids/KidsDashboard';
import ElderlyDashboard from './elderly/ElderlyDashboard';
import FamilyDashboard from './family/FamilyDashboard';

export default function Dashboard() {
  const p = useActiveProfile();
  if (p?.mode === 'kids') return <KidsDashboard />;
  if (p?.mode === 'elderly') return <ElderlyDashboard />;
  return <FamilyDashboard />;
}
