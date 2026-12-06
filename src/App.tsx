import { useEffect, type ReactNode } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useActiveProfile, useSettings } from './store/store';
import { Layout } from './components/Layout';
import { ToastHost, toast } from './components/Toast';
import { SOSHost } from './components/SOS';
import { ReminderEngine } from './components/ReminderEngine';
import { NativeBackHandler } from './components/BackButton';
import { BrightnessController } from './components/Brightness';
import { Splash } from './components/Splash';
import Landing from './features/Landing';
import Dashboard from './features/Dashboard';
import KidsDashboard from './features/kids/KidsDashboard';
import ElderlyDashboard from './features/elderly/ElderlyDashboard';
import FamilyDashboard from './features/family/FamilyDashboard';
import Routines from './features/routines/Routines';
import Homework from './features/routines/Homework';
import Reminders from './features/reminders/Reminders';
import CalendarPage from './features/calendar/CalendarPage';
import Belongings from './features/belongings/Belongings';
import MoodPage from './features/mood/MoodPage';
import Guides from './features/guides/Guides';
import Journey from './features/journey/Journey';
import SmartHome from './features/smarthome/SmartHome';
import FoodPlanner from './features/food/FoodPlanner';
import Contacts from './features/contacts/Contacts';
import Notes from './features/notes/Notes';
import EaseChat from './features/ai/EaseChat';
import SafetyCentre from './features/safety/SafetyCentre';
import SettingsPage from './features/settings/SettingsPage';
import ProfilePage from './features/profile/ProfilePage';
import HowItWorks from './features/system/HowItWorks';
import Games from './features/kids/Games';
import Alarms from './features/alarms/Alarms';
import { startNativeReminderSync } from './lib/nativeAlarms';

function useApplyAccessibility() {
  const s = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--font-scale', String(s.fontScale));
    const dark = s.theme === 'dark' || (s.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', dark);
    root.classList.toggle('hc', s.highContrast);
    root.classList.toggle('reduce-motion', s.reducedMotion);
    root.classList.toggle('large-targets', s.largeTargets);
    root.lang = s.language;
  }, [s]);
}

function RequireProfile({ children }: { children: ReactNode }) {
  const p = useActiveProfile();
  const loc = useLocation();
  if (!p) return <Navigate to="/" replace state={{ from: loc.pathname }} />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  useApplyAccessibility();
  useEffect(() => startNativeReminderSync(), []);
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => {
    let last = 0;
    const onFail = () => {
      if (Date.now() - last < 10000) return;
      last = Date.now();
      toast.error('This device is out of storage space, so the last change could not be saved. Try removing some photos or voice notes.');
    };
    window.addEventListener('life-ease-save-failed', onFail);
    return () => window.removeEventListener('life-ease-save-failed', onFail);
  }, []);
  const page = (el: ReactNode) => <RequireProfile>{el}</RequireProfile>;
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={page(<Dashboard />)} />
        <Route path="/kids" element={page(<KidsDashboard />)} />
        <Route path="/elderly" element={page(<ElderlyDashboard />)} />
        <Route path="/family" element={page(<FamilyDashboard />)} />
        <Route path="/routines" element={page(<Routines />)} />
        <Route path="/homework" element={page(<Homework />)} />
        <Route path="/games" element={page(<Games />)} />
        <Route path="/alarms" element={page(<Alarms />)} />
        <Route path="/reminders" element={page(<Reminders />)} />
        <Route path="/calendar" element={page(<CalendarPage />)} />
        <Route path="/belongings" element={page(<Belongings />)} />
        <Route path="/mood" element={page(<MoodPage />)} />
        <Route path="/guides" element={page(<Guides />)} />
        <Route path="/guides/:id" element={page(<Guides />)} />
        <Route path="/journey" element={page(<Journey />)} />
        <Route path="/smart-home" element={page(<SmartHome />)} />
        <Route path="/food" element={page(<FoodPlanner />)} />
        <Route path="/contacts" element={page(<Contacts />)} />
        <Route path="/notes" element={page(<Notes />)} />
        <Route path="/ease" element={page(<EaseChat />)} />
        <Route path="/safety" element={page(<SafetyCentre />)} />
        <Route path="/settings" element={page(<SettingsPage />)} />
        <Route path="/profile" element={page(<ProfilePage />)} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <NativeBackHandler />
      <BrightnessController />
      <SOSHost />
      <ReminderEngine />
      <ToastHost />
      <Splash />
    </>
  );
}
