import { Link } from 'react-router-dom';
import { BackButton, HomeButton } from '../../components/BackButton';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { useActiveProfile } from '../../store/store';
import { firebaseConfigured } from '../../lib/firebase';

const Box = ({ title, items, cls }: { title: string; items: string[]; cls: string }) => (
  <div className={`rounded-3xl p-4 shadow-soft ${cls}`}>
    <p className="font-display text-lg font-extrabold">{title}</p>
    <ul className="text-sm mt-1 space-y-0.5">{items.map((i) => <li key={i}>• {i}</li>)}</ul>
  </div>
);

export default function HowItWorks() {
  const profile = useActiveProfile();
  const journey = [
    ['Open LIFE-EASE', '/'], ['Select Kids Mode or Elderly Mode', '/'], ['Create a daily routine', '/routines'], ['Complete an activity', '/dashboard'],
    ['Ask EASE AI a question', '/ease?q=What should I do next?'], ['Use Where Did I Keep It?', '/belongings'], ['Open Mood & Feelings', '/mood'],
    ['Demonstrate the SOS Circle interface', '/safety'], ['Show Family Care Circle', '/family'], ['Show the Independence Journey', '/journey'],
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-10">
      <header className="flex items-center gap-3">
        <BackButton />
        <HomeButton />
        <Link to={profile ? '/dashboard' : '/'} className="flex items-center gap-2"><img src="/icon.svg" alt="" className="h-10 w-10" /><span className="font-display text-2xl font-extrabold text-teal-800 dark:text-teal-200">LIFE-EASE</span></Link>
        <span className="text-ink-500">/ How it works</span>
      </header>

      <section>
        <h1 className="font-display text-4xl font-extrabold">System design</h1>
        <p className="text-lg text-ink-700 dark:text-slate-300 mt-1">User → LIFE-EASE Interface → Firebase Backend → OpenAI API / Notification Services → User Response</p>
        <div className="mt-6 grid lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-center gap-3">
          <Box title="👧👵 User" cls="bg-yellow-100 text-ink-900" items={['Child, elder or caregiver', 'Voice or text input', 'Touch / keyboard', 'EN · ಕನ್ನಡ · हिन्दी']} />
          <ArrowRight className="hidden lg:block text-teal-600 mx-auto" /><ArrowDown className="lg:hidden text-teal-600 mx-auto" />
          <Box title="📱 LIFE-EASE Interface" cls="bg-mint-100 text-ink-900" items={['React + TypeScript + Tailwind PWA', 'Offline store + service worker', 'Web Speech (STT/TTS)', 'Offline EASE engine', 'Reminder engine']} />
          <ArrowRight className="hidden lg:block text-teal-600 mx-auto" /><ArrowDown className="lg:hidden text-teal-600 mx-auto" />
          <Box title="🔥 Firebase Backend" cls="bg-orange-100 text-ink-900" items={['Authentication', 'Cloud Firestore + Security Rules', 'Storage (voice notes)', 'Cloud Functions', 'Cloud Messaging']} />
          <ArrowRight className="hidden lg:block text-teal-600 mx-auto" /><ArrowDown className="lg:hidden text-teal-600 mx-auto" />
          <Box title="🤖 OpenAI / 🔔 FCM" cls="bg-sky-100 text-ink-900" items={['easeChat → OpenAI (server-side key)', 'Safety system prompt + guards', 'notifyCaregivers → FCM push', 'checkMissedCheckins (scheduled)']} />
        </div>
        <p className="mt-4 text-sm">Current mode: <b>{firebaseConfigured ? 'Firebase connected' : 'On-device demo mode (Firebase not configured)'}</b>. The response returns to the user as text, speech and notifications.</p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white dark:bg-slate-800 p-6 border border-teal-100 dark:border-slate-700">
          <h2 className="font-display text-2xl font-extrabold mb-3">Inputs → Outputs</h2>
          <table className="w-full text-sm">
            <thead><tr className="text-left"><th className="py-1">Input</th><th>Output</th></tr></thead>
            <tbody className="divide-y divide-teal-100 dark:divide-slate-700">
              {[['Voice / text question', 'EASE reply (text + speech), action buttons'], ['Routine & reminder entries', 'Timed alerts, checklists, progress'], ['Mood selection (+ optional note)', 'Supportive reply, calming ideas, trusted-contact prompt'], ['Saved belongings', 'Searchable, spoken locations'], ['SOS choice', 'Confirmed call (tel:), honest caregiver-alert status'], ['Completed activities', 'Stars, badges, weekly journey'], ['Safe-at-Home check-ins', 'Countdown; missed-check-in alert to approved caregivers']].map(([a, b]) => <tr key={a}><td className="py-2 pr-3 font-semibold">{a}</td><td>{b}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div className="rounded-3xl bg-white dark:bg-slate-800 p-6 border border-teal-100 dark:border-slate-700">
          <h2 className="font-display text-2xl font-extrabold mb-3">Firestore collections</h2>
          <div className="flex flex-wrap gap-2 text-sm font-mono">
            {['users', 'family_groups', 'routines', 'tasks', 'reminders', 'trusted_contacts', 'activity_logs', 'food_preferences', 'saved_memories', 'mood_entries', 'assistance_requests', 'smart_devices', 'appointments', 'user_settings', 'notes', 'safe_home_sessions', 'family_links'].map((c) => <span key={c} className="rounded-full bg-mint-100 dark:bg-teal-900/40 px-3 py-1">{c}</span>)}
          </div>
          <p className="text-sm mt-3">Every document has <code>ownerUid</code>, <code>profileId</code>, <code>createdAt/updatedAt</code> and a consent-derived <code>sharedWith[]</code>. Security rules allow owners full access and approved family members read access only to what was shared.</p>
        </div>
      </section>

      <section className="rounded-3xl bg-white dark:bg-slate-800 p-6 border border-teal-100 dark:border-slate-700">
        <h2 className="font-display text-2xl font-extrabold mb-3">Demonstration journey</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {journey.map(([label, to], i) => (
            <li key={label}><Link to={profile || i < 2 ? to : '/'} className="flex items-center gap-3 rounded-2xl bg-cream-100 dark:bg-slate-700 p-3 hover:bg-mint-100 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-full bg-teal-600 text-white font-extrabold shrink-0">{i + 1}</span>{label}</Link></li>
          ))}
        </ol>
        <p className="text-sm mt-3">Tip: on the home screen choose <b>“Try the demo family”</b> to load sample Kids, Elderly and Caregiver profiles with sample routines, medicines (entered by a caregiver), belongings and consented sharing.</p>
      </section>

      <section className="rounded-3xl bg-white dark:bg-slate-800 p-6 border border-teal-100 dark:border-slate-700">
        <h2 className="font-display text-2xl font-extrabold mb-3">Real vs. simulated</h2>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-teal-100 dark:divide-slate-700">
            {[['Routines, reminders, belongings, mood, food, notes, progress', '✅ Real (on-device; Firestore sync when configured)'], ['Voice input & spoken responses', '✅ Real where the browser supports Web Speech'], ['One-tap calling', '✅ Real: opens the phone dialler after confirmation (call connection cannot be verified)'], ['EASE AI', '✅ Cloud: OpenAI via Cloud Function when configured · ✅ Offline EASE rule engine always'], ['Caregiver push alerts', '⚙️ Real when Firebase + FCM are configured; otherwise clearly reported as unavailable'], ['Smart Home devices', '🧪 Simulated demo controls (labelled). Real devices need Google Home / Matter integration'], ['Danger detection', '🚫 Not claimed. Safe-at-Home is a check-in timer only']].map(([a, b]) => <tr key={a}><td className="py-2 pr-3 font-semibold">{a}</td><td>{b}</td></tr>)}
          </tbody>
        </table>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {[['Empathise', 'Children forget steps & hide worries; elders juggle medicines, misplace things and feel lonely; caregivers worry from afar.'], ['Define', 'One simple, multilingual place for routines, memory, feelings and help — without surveillance.'], ['Ideate', '11 signature features: Mood button, Safe-at-Home, Where Did I Keep It?, SOS Circle, languages, guides, journey, smart home, offline, care circle, food planner.'], ['Prototype', 'Offline-first PWA + Firebase + OpenAI function with safety guards.'], ['Test', 'Keyboard & screen-reader checks, large-text and high-contrast passes, offline mode, voice in 3 languages.']].map(([h, b]) => (
          <div key={h} className="rounded-3xl bg-gradient-to-br from-mint-100 to-sky-100 text-ink-900 p-4"><p className="font-display font-extrabold text-lg">{h}</p><p className="text-sm mt-1">{b}</p></div>
        ))}
      </section>
    </div>
  );
}
