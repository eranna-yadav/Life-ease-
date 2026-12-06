import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, ShieldCheck, Bell, UserPlus, Copy, Lock, Plus } from 'lucide-react';
import { useAppState, useActiveProfile, upsert, setActiveProfile } from '../../store/store';
import type { FamilyGroup, FamilyLink, Profile, SharePermission } from '../../store/types';
import { useT } from '../../i18n';
import { Button, Card, Modal, Notice, PageHeader, Toggle, Input, Field } from '../../components/ui';
import { ProfileForm } from '../ProfileForm';
import { ReminderForm } from '../reminders/Reminders';
import { MOODS } from '../../data/moods';
import { todayKey, formatTime, cx } from '../../lib/util';
import { useAuth } from '../../lib/auth';
import { createFamilyGroup, requestJoin, approveMember, watchFamilyGroups, remoteLinkId } from '../../lib/sync';
import { toast } from '../../components/Toast';
import { sameHousehold, isDemoProfile } from '../../store/seed';

const PERMS: SharePermission[] = ['progress', 'mood', 'reminders', 'appointments', 'notes', 'food', 'sos', 'manage_reminders'];

/** Returns the permissions `owner` has granted to `member` (consent records). */
export function useGrant(ownerId: string, memberId: string) {
  return useAppState((s) => s.family_links.find((l) => !l.deleted && l.ownerProfileId === ownerId && l.memberProfileId === memberId && l.status === 'approved'));
}

export default function FamilyDashboard() {
  const { t } = useT();
  const me = useActiveProfile()!;
  const profiles = useAppState((s) => s.profiles);
  const links = useAppState((s) => s.family_links.filter((l) => !l.deleted));
  const [adding, setAdding] = useState(false);
  const [permFor, setPermFor] = useState<Profile | null>(null);
  const [remindFor, setRemindFor] = useState<Profile | null>(null);
  const inDemo = isDemoProfile(me.id);
  const others = profiles.filter((p) => p.id !== me.id && sameHousehold(p.id, me.id));
  // Remote profiles that other accounts have shared with me (via approved cloud links).
  const remoteShared = links.filter((l) => l._ownerUid && l.remoteUid);

  return (
    <div>
      <PageHeader icon="🤝" title={t('family_title')} subtitle={t('family_consentNote')} actions={inDemo ? undefined : <Button onClick={() => setAdding(true)}><UserPlus size={18} /> {t('profile_new')}</Button>} />
      {inDemo && <Notice tone="info">✨ This is the demo family. It only shows Priya, Aarav and Lakshmi Ajji. Your own profiles are kept separate – create them from the front page.</Notice>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {others.map((p) => <MemberCard key={p.id} owner={p} viewer={me} onPerms={() => setPermFor(p)} onRemind={() => setRemindFor(p)} />)}
        {remoteShared.map((l) => <RemoteMemberCard key={l.id} link={l} />)}
        {others.length === 0 && remoteShared.length === 0 && (
          <Card className="md:col-span-2"><p>{t('nothingYet')}</p>{!inDemo && <Button className="mt-3" onClick={() => setAdding(true)}><Plus size={18} /> {t('profile_new')}</Button>}</Card>
        )}
      </div>

      <AssistanceList />
      <RemoteFamily />

      <Modal open={adding} onClose={() => setAdding(false)} title={t('profile_new')}>
        <ProfileForm initialMode="elderly" onDone={() => setAdding(false)} />
      </Modal>
      <Modal open={!!permFor} onClose={() => setPermFor(null)} title={`${t('family_permissions')} – ${permFor?.name}`} wide>
        {permFor && <PermissionEditor owner={permFor} member={me} />}
      </Modal>
      <Modal open={!!remindFor} onClose={() => setRemindFor(null)} title={`${t('family_addReminder')} ${remindFor?.name}`}>
        {remindFor && <ReminderForm profileId={remindFor.id} createdBy={me.id} onDone={() => { setRemindFor(null); toast.success(t('saved')); }} />}
      </Modal>
    </div>
  );
}

function MemberCard({ owner, viewer, onPerms, onRemind }: { owner: Profile; viewer: Profile; onPerms: () => void; onRemind: () => void }) {
  const { t } = useT();
  const nav = useNavigate();
  const grant = useGrant(owner.id, viewer.id);
  const perms = grant?.permissions || [];
  const s = useAppState((st) => st);
  const summary = useMemo(() => {
    const today = todayKey();
    const logs = s.activity_logs.filter((l) => !l.deleted && l.profileId === owner.id && l.date === today);
    const tasksTotal = s.routines.filter((r) => !r.deleted && r.profileId === owner.id).reduce((n, r) => n + r.tasks.length, 0);
    const mood = s.mood_entries.filter((m) => !m.deleted && m.profileId === owner.id && m.shareWithFamily).sort((a, b) => b.createdAt - a.createdAt)[0];
    const day = new Date().getDay();
    const meds = s.reminders.filter((r) => !r.deleted && r.profileId === owner.id && r.kind === 'medicine' && r.enabled && r.days.includes(day));
    const medsTaken = meds.filter((m) => logs.some((l) => l.refId === `rem:${m.id}`)).length;
    const appt = s.appointments.filter((a) => !a.deleted && a.profileId === owner.id && a.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
    const sos = s.assistance_requests.filter((a) => !a.deleted && a.profileId === owner.id && a.createdAt > Date.now() - 86400000);
    return { done: logs.filter((l) => l.type === 'task_complete').length, tasksTotal, mood, meds: meds.length, medsTaken, appt, sos };
  }, [s, owner.id]);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="text-5xl" aria-hidden>{owner.avatar}</span>
        <div className="flex-1">
          <h2 className="font-display text-2xl font-extrabold">{owner.name}</h2>
          <p className="text-sm text-ink-500 dark:text-slate-400">{t(owner.mode === 'kids' ? 'nav_kids' : owner.mode === 'elderly' ? 'nav_elderly' : 'nav_family')}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => { setActiveProfile(owner.id); nav('/dashboard'); }}>{t('open')}</Button>
      </div>
      {!grant ? (
        <Notice tone="info" icon={<Lock size={18} />}>{owner.name} has not shared anything with you yet. Sharing is chosen by {owner.mode === 'kids' ? 'the child together with their guardian' : owner.name}.</Notice>
      ) : (
        <ul className="space-y-2 text-sm">
          {perms.includes('progress') && <li className="flex justify-between rounded-xl bg-mint-50 dark:bg-slate-700 px-3 py-2"><span>✅ {t('perm_progress')}</span><b>{summary.done}/{summary.tasksTotal}</b></li>}
          {perms.includes('reminders') && summary.meds > 0 && <li className="flex justify-between rounded-xl bg-sky-50 dark:bg-slate-700 px-3 py-2"><span>💊 {t('elderly_medicines')}</span><b>{summary.medsTaken}/{summary.meds}</b></li>}
          {perms.includes('mood') && <li className="flex justify-between rounded-xl bg-yellow-50 dark:bg-slate-700 px-3 py-2"><span>💛 {t('perm_mood')}</span><b>{summary.mood ? `${MOODS.find((m) => m.key === summary.mood!.mood)?.emoji} ${t(`mood_${summary.mood.mood}` as 'mood_happy')}` : '—'}</b></li>}
          {perms.includes('appointments') && <li className="flex justify-between rounded-xl bg-purple-50 dark:bg-slate-700 px-3 py-2"><span>📅 {t('cal_upcoming')}</span><b className="text-right">{summary.appt ? `${summary.appt.title} · ${summary.appt.date} ${formatTime(summary.appt.time)}` : '—'}</b></li>}
          {perms.includes('sos') && summary.sos.length > 0 && <li className="rounded-xl bg-red-50 text-red-900 dark:bg-red-900/40 dark:text-red-100 px-3 py-2 font-bold">🆘 {summary.sos.length} {t('family_requests').toLowerCase()} (24h)</li>}
        </ul>
      )}
      <div className="flex flex-wrap gap-2 mt-auto pt-2">
        <Button size="sm" variant="soft" onClick={onPerms}><ShieldCheck size={16} /> {t('family_permissions')}</Button>
        {perms.includes('manage_reminders') && <Button size="sm" variant="secondary" onClick={onRemind}><Bell size={16} /> {t('reminder_new')}</Button>}
      </div>
    </Card>
  );
}

function RemoteMemberCard({ link }: { link: FamilyLink }) {
  const { t } = useT();
  const s = useAppState((st) => st);
  const pid = `remote:${link._ownerUid}:${link.ownerProfileId}`;
  const today = todayKey();
  const done = s.activity_logs.filter((l) => !l.deleted && l.profileId === pid && l.date === today).length;
  const mood = s.mood_entries.filter((m) => !m.deleted && m.profileId === pid).sort((a, b) => b.createdAt - a.createdAt)[0];
  const [remind, setRemind] = useState(false);
  return (
    <Card className="flex flex-col gap-3 border-sky-300">
      <div className="flex items-center gap-3">
        <span className="text-5xl" aria-hidden>{link.ownerProfileAvatar || '👤'}</span>
        <div><h2 className="font-display text-2xl font-extrabold">{link.ownerProfileName}</h2><p className="text-sm text-sky-700 dark:text-sky-300">☁️ Connected family device</p></div>
      </div>
      <p className="text-sm">{t('family_share')}: {link.permissions.map((p) => t(`perm_${p}` as 'perm_mood')).join(', ')}</p>
      {link.permissions.includes('progress') && <p>✅ {done} {t('completed').toLowerCase()} {t('today').toLowerCase()}</p>}
      {link.permissions.includes('mood') && mood && <p>💛 {t(`mood_${mood.mood}` as 'mood_happy')}</p>}
      {link.permissions.includes('manage_reminders') && <Button size="sm" variant="secondary" onClick={() => setRemind(true)}><Bell size={16} /> {t('reminder_new')}</Button>}
      <Modal open={remind} onClose={() => setRemind(false)} title={`${t('family_addReminder')} ${link.ownerProfileName}`}>
        <ReminderForm profileId={pid} ownerUid={link._ownerUid} createdBy={link.remoteUid!} onDone={() => setRemind(false)} />
      </Modal>
    </Card>
  );
}

/** Consent editor. The owner (or a child's guardian) decides what each family member may see. */
export function PermissionEditor({ owner, member }: { owner: Profile; member: Profile }) {
  const { t } = useT();
  const grant = useGrant(owner.id, member.id);
  const [perms, setPerms] = useState<SharePermission[]>(grant?.permissions || []);
  const [consent, setConsent] = useState(false);
  const isGuardian = owner.mode === 'kids' && owner.guardianId === member.id;
  const save = () => {
    upsert('family_links', { id: grant?.id, profileId: owner.id, ownerProfileId: owner.id, memberProfileId: member.id, status: perms.length ? 'approved' : 'revoked', permissions: perms });
    toast.success(t('saved'));
  };
  return (
    <div className="space-y-3">
      <Notice tone="safety" icon={<ShieldCheck size={18} />}>{t('family_consentNote')}</Notice>
      <p className="font-bold">{owner.name} → {member.name}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
        {PERMS.map((p) => <Toggle key={p} label={t(`perm_${p}` as 'perm_mood')} checked={perms.includes(p)} onChange={(v) => setPerms((x) => (v ? [...x, p] : x.filter((y) => y !== p)))} />)}
      </div>
      <label className="flex items-start gap-3 rounded-2xl bg-cream-100 dark:bg-slate-800 p-3">
        <input type="checkbox" className="mt-1 h-6 w-6 accent-teal-600" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>{owner.mode === 'kids' ? `I am ${owner.name}’s guardian${isGuardian ? '' : ' (or ' + owner.name + ' is with their guardian)'} and we agreed on this together.` : `${owner.name} has agreed to share these items. It can be changed or stopped at any time.`}</span>
      </label>
      <div className="flex gap-2 justify-end">
        {grant && <Button variant="secondary" onClick={() => { upsert('family_links', { ...grant, status: 'revoked', permissions: [] }); setPerms([]); toast.success(t('family_revoke')); }}>{t('family_revoke')}</Button>}
        <Button disabled={!consent} onClick={save}>{t('save')}</Button>
      </div>
    </div>
  );
}

function AssistanceList() {
  const { t } = useT();
  const s = useAppState((st) => st);
  const viewer = useActiveProfile()!;
  const visible = s.assistance_requests.filter((a) => !a.deleted && (a.profileId.startsWith('remote:') || s.family_links.some((l) => !l.deleted && l.status === 'approved' && l.ownerProfileId === a.profileId && l.memberProfileId === viewer.id && l.permissions.includes('sos')))).sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
  if (!visible.length) return null;
  const name = (pid: string) => s.profiles.find((p) => p.id === pid)?.name || s.family_links.find((l) => pid.endsWith(l.ownerProfileId))?.ownerProfileName || '—';
  return (
    <Card className="mt-6">
      <h2 className="font-display text-xl font-extrabold mb-3">🆘 {t('family_requests')}</h2>
      <ul className="divide-y divide-teal-100 dark:divide-slate-700">
        {visible.map((a) => (
          <li key={a.id} className="py-2 flex flex-wrap items-center gap-3">
            <span className={cx('rounded-full px-2 py-0.5 text-xs font-bold', a.type === 'emergency' ? 'bg-red-100 text-red-800' : a.type === 'unsafe' ? 'bg-orange-100 text-orange-800' : 'bg-teal-100 text-teal-800')}>{a.type}</span>
            <b>{name(a.profileId)}</b>
            <span className="text-sm text-ink-500 dark:text-slate-400">{new Date(a.createdAt).toLocaleString()}</span>
            <span className="text-sm">{a.detail} · <i>{a.status.replace('_', ' ')}</i></span>
            {a.status !== 'resolved' && <Button size="sm" variant="ghost" onClick={() => upsert('assistance_requests', { ...a, status: 'resolved' })}>✓ Resolved</Button>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Cross-device family connection (requires Firebase): invite code → request → owner approval → per-person sharing. */
function RemoteFamily() {
  const { t } = useT();
  const { user, configured } = useAuth();
  const me = useActiveProfile()!;
  const profiles = useAppState((s) => s.profiles.filter((p) => !isDemoProfile(p.id)));
  const [groups, setGroups] = useState<FamilyGroup[]>([]);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [shareTo, setShareTo] = useState<{ uid: string; name: string } | null>(null);
  useEffect(() => (user ? watchFamilyGroups(user.uid, setGroups) : undefined), [user]);

  return (
    <Card className="mt-6">
      <h2 className="font-display text-xl font-extrabold mb-1 flex items-center gap-2"><Users /> {t('family_connectRemote')}</h2>
      {!configured ? (
        <Notice tone="warn">Connecting family members on other phones needs Firebase (Authentication + Firestore). Add your Firebase keys to <code>.env</code> and deploy the security rules — see README → “Connect Firebase”. Profiles on this device already work without it.</Notice>
      ) : !user ? (
        <Notice tone="info">Sign in under <Link to="/settings#cloud" className="underline font-bold">{t('settings_cloud')}</Link> to invite family members on other devices.</Notice>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g.id} className="rounded-2xl border-2 border-teal-100 dark:border-slate-700 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <b className="text-lg">{g.name}</b>
                {g.ownerUid === user.uid && <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 dark:bg-teal-900/40 px-3 py-1 font-mono font-bold">{t('family_inviteCode')}: {g.inviteCode}
                  <button aria-label="Copy" onClick={() => { void navigator.clipboard?.writeText(g.inviteCode || ''); toast.success('Copied'); }}><Copy size={16} /></button></span>}
              </div>
              <ul className="mt-3 space-y-2">
                {Object.entries(g.members || {}).filter(([uid]) => uid !== user.uid).map(([uid, m]) => (
                  <li key={uid} className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{m.name}</span>
                    <span className={cx('rounded-full px-2 text-xs font-bold', m.status === 'approved' ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800')}>{m.status === 'approved' ? '✓' : t('family_pending')}</span>
                    {m.status === 'pending' && g.ownerUid === user.uid && <Button size="sm" onClick={async () => { await approveMember(g.id, uid); toast.success(t('family_approve')); }}>{t('family_approve')}</Button>}
                    {m.status === 'approved' && <Button size="sm" variant="soft" onClick={() => setShareTo({ uid, name: m.name })}><ShieldCheck size={14} /> {t('family_permissions')}</Button>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="flex flex-wrap gap-3 items-end">
            {groups.length === 0 && <Button disabled={busy} onClick={async () => { setBusy(true); try { await createFamilyGroup(user.uid, `${me.name}’s family`, user.displayName || me.name); toast.success('Family created'); } catch (e) { toast.error((e as Error).message); } setBusy(false); }}>{t('add')} family group</Button>}
            <Field label={t('family_join')}><Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" maxLength={6} className="uppercase w-40" /></Field>
            <Button variant="secondary" disabled={busy || code.length < 6} onClick={async () => { setBusy(true); try { await requestJoin(code, user.displayName || me.name); toast.success(t('family_pending')); setCode(''); } catch (e) { toast.error((e as Error).message); } setBusy(false); }}>{t('family_join')}</Button>
          </div>
        </div>
      )}
      <Modal open={!!shareTo} onClose={() => setShareTo(null)} title={`${t('family_share')} ${shareTo?.name}`} wide>
        {shareTo && user && profiles.map((p) => <RemoteShareRow key={p.id} owner={p} memberUid={shareTo.uid} memberName={shareTo.name} myUid={user.uid} />)}
      </Modal>
    </Card>
  );
}

function RemoteShareRow({ owner, memberUid, memberName, myUid }: { owner: Profile; memberUid: string; memberName: string; myUid: string }) {
  const { t } = useT();
  const id = remoteLinkId(myUid, owner.id, memberUid);
  const link = useAppState((s) => s.family_links.find((l) => l.id === id && !l.deleted));
  const [perms, setPerms] = useState<SharePermission[]>(link?.status === 'approved' ? link.permissions : []);
  return (
    <div className="rounded-2xl border border-teal-100 dark:border-slate-700 p-3 mb-3">
      <p className="font-bold mb-2">{owner.avatar} {owner.name} → {memberName}</p>
      <div className="flex flex-wrap gap-2">
        {PERMS.map((p) => (
          <button key={p} aria-pressed={perms.includes(p)} onClick={() => setPerms((x) => (x.includes(p) ? x.filter((y) => y !== p) : [...x, p]))} className={cx('rounded-full px-3 py-1.5 text-sm font-bold border-2', perms.includes(p) ? 'bg-teal-600 text-white border-teal-600' : 'border-teal-200')}>{t(`perm_${p}` as 'perm_mood')}</button>
        ))}
      </div>
      <Button size="sm" className="mt-2" onClick={() => { upsert('family_links', { id, profileId: owner.id, ownerProfileId: owner.id, memberProfileId: `uid:${memberUid}`, remoteUid: memberUid, remoteName: memberName, ownerProfileName: owner.name, ownerProfileMode: owner.mode, ownerProfileAvatar: owner.avatar, status: perms.length ? 'approved' : 'revoked', permissions: perms }); toast.success(t('saved')); }}>{t('save')}</Button>
    </div>
  );
}
