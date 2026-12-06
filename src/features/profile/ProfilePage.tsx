import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, RefreshCw, Settings, Users } from 'lucide-react';
import { useActiveProfile, saveProfile, setActiveProfile } from '../../store/store';
import type { Profile } from '../../store/types';
import { useT, pick } from '../../i18n';
import { Button, Card, Field, Input, Modal, Notice, inputCls } from '../../components/ui';
import { MicButton } from '../../components/Voice';
import { ProfileForm } from '../ProfileForm';
import { INTERESTS, AGE_BANDS, interestById, profileTitle, titleSuggestions } from '../../data/interests';
import { toast } from '../../components/Toast';
import { cx } from '../../lib/util';

/** Big badge showing the person's special title (or nothing if turned off). */
export function TitleBadge({ profile, className }: { profile: Profile; className?: string }) {
  const { lang } = useT();
  const title = profileTitle(profile, lang);
  if (!title) return null;
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-100 via-yellow-50 to-mint-100 border-2 border-amber-200 px-3 py-1 font-extrabold text-amber-900 dark:from-amber-900/40 dark:via-slate-800 dark:to-teal-900/40 dark:text-amber-100 dark:border-amber-700', className)}>
      <span aria-hidden>{title.emoji}</span> {title.text}
    </span>
  );
}

export default function ProfilePage() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const profile = useActiveProfile()!;
  const [editBasics, setEditBasics] = useState(false);
  const [editDetails, setEditDetails] = useState(false);
  const [custom, setCustom] = useState(profile.customTitle || '');
  const suggestions = titleSuggestions(profile);
  const update = (patch: Partial<Profile>) => saveProfile({ ...profile, ...patch });
  const modeLabel = t(profile.mode === 'kids' ? 'nav_kids' : profile.mode === 'elderly' ? 'nav_elderly' : 'nav_family');
  const titleMode = profile.titleMode || 'auto';

  return (
    <div className="space-y-6 max-w-3xl">
      <Card className="text-center bg-gradient-to-br from-mint-100 via-white to-sky-100 dark:from-teal-900/40 dark:via-slate-800 dark:to-slate-800">
        <span className="block text-7xl mb-2" aria-hidden>{profile.avatar}</span>
        <h1 className="font-display text-3xl font-extrabold">{profile.name}</h1>
        <div className="mt-2 min-h-[2.5rem]"><TitleBadge profile={profile} className="text-lg" /></div>
        <p className="text-ink-500 dark:text-slate-400 font-semibold">{modeLabel}{profile.ageBand ? ` · ${t('profile_age')} ${profile.ageBand}` : ''}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={() => setEditBasics(true)}><Pencil size={18} aria-hidden /> {t('profile_name')} & {t('profile_avatar').toLowerCase()}</Button>
          <Button variant="secondary" onClick={() => { setActiveProfile(null); nav('/'); }}><Users size={18} aria-hidden /> {t('profile_switch')}</Button>
          <Button variant="secondary" onClick={() => nav('/settings')}><Settings size={18} aria-hidden /> {t('settings_open')}</Button>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="font-display text-xl font-extrabold">🙂 {t('profile_about')}</h2>
          <Button onClick={() => setEditDetails(true)}><Pencil size={18} aria-hidden /> {t('profile_edit')}</Button>
        </div>
        <dl className="space-y-4">
          <div>
            <dt className="font-bold text-teal-800 dark:text-teal-200">{t('profile_age')}</dt>
            <dd>{profile.ageBand || <span className="text-ink-500">{t('profile_notSet')}</span>}</dd>
          </div>
          <div>
            <dt className="font-bold text-teal-800 dark:text-teal-200">{t('profile_interests')}</dt>
            <dd className="flex flex-wrap gap-2 mt-1">
              {(profile.interests || []).length ? profile.interests!.map((id) => {
                const i = interestById(id);
                return i ? <span key={id} className="rounded-full bg-mint-100 dark:bg-teal-900/40 px-3 py-1 font-bold">{i.emoji} {pick(i.label, lang)}</span> : null;
              }) : <span className="text-ink-500">{t('profile_notSet')}</span>}
            </dd>
          </div>
          <div>
            <dt className="font-bold text-teal-800 dark:text-teal-200">{t('profile_hobbies')}</dt>
            <dd>{profile.hobbies || <span className="text-ink-500">{t('profile_notSet')}</span>}</dd>
          </div>
          <div>
            <dt className="font-bold text-teal-800 dark:text-teal-200">{t('profile_about')}</dt>
            <dd className="whitespace-pre-line">{profile.about || <span className="text-ink-500">{t('profile_notSet')}</span>}</dd>
          </div>
        </dl>
        <p className="text-sm text-ink-500 dark:text-slate-400 mt-4">🔒 {t('profile_privacy')}</p>
      </Card>

      <Card>
        <h2 className="font-display text-xl font-extrabold mb-1">🏅 {t('profile_myTitle')}</h2>
        <p className="text-sm text-ink-500 dark:text-slate-400 mb-3">{(profile.interests || []).length ? t('profile_titleHint') : t('profile_addMore')}</p>
        {titleMode !== 'off' && <div className="mb-4"><TitleBadge profile={profile} className="text-xl px-4 py-2" /></div>}
        <div className="flex flex-wrap gap-2">
          {titleMode === 'off' ? (
            <Button onClick={() => update({ titleMode: 'auto' })}>{t('profile_titleOn')}</Button>
          ) : (
            <>
              <Button onClick={() => update({ titleMode: 'auto', titleIndex: ((profile.titleIndex || 0) + 1) % suggestions.length })}><RefreshCw size={18} aria-hidden /> {t('profile_tryAnother')}</Button>
              <Button variant="ghost" onClick={() => update({ titleMode: 'off' })}>{t('profile_titleOff')}</Button>
            </>
          )}
        </div>
        {titleMode !== 'off' && (
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!custom.trim()) return; update({ titleMode: 'custom', customTitle: custom.trim().slice(0, 40) }); toast.success(t('saved')); }}>
            <label className="sr-only" htmlFor="own-title">{t('profile_ownTitle')}</label>
            <Input id="own-title" value={custom} maxLength={40} placeholder={t('profile_ownTitle')} onChange={(e) => setCustom(e.target.value)} />
            <Button type="submit" variant="secondary">{t('save')}</Button>
          </form>
        )}
      </Card>

      <Modal open={editBasics} onClose={() => setEditBasics(false)} title={t('profile_edit')}>
        {editBasics && <ProfileForm existing={profile} onDone={() => setEditBasics(false)} />}
      </Modal>
      <Modal open={editDetails} onClose={() => setEditDetails(false)} title={t('profile_about')}>
        {editDetails && <DetailsForm profile={profile} onDone={() => setEditDetails(false)} />}
      </Modal>
    </div>
  );
}

function DetailsForm({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const { t, lang } = useT();
  const [ageBand, setAgeBand] = useState(profile.ageBand || '');
  const [interests, setInterests] = useState<string[]>(profile.interests || []);
  const [hobbies, setHobbies] = useState(profile.hobbies || '');
  const [about, setAbout] = useState(profile.about || '');
  const toggle = (id: string) => setInterests((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        // New interests → start from the first title idea again (unless the person wrote their own).
        const changed = interests.join() !== (profile.interests || []).join();
        saveProfile({ ...profile, ageBand: ageBand || undefined, interests, hobbies: hobbies.trim(), about: about.trim(), ...(changed && profile.titleMode !== 'custom' ? { titleIndex: 0 } : {}) });
        toast.success(t('saved'));
        onDone();
      }}
    >
      <fieldset>
        <legend className="font-bold mb-2">{t('profile_age')} <span className="font-normal text-ink-500">({t('optional')})</span></legend>
        <div className="flex flex-wrap gap-2">
          {AGE_BANDS[profile.mode].map((b) => (
            <button type="button" key={b} aria-pressed={ageBand === b} onClick={() => setAgeBand(ageBand === b ? '' : b)} className={cx('rounded-full px-4 py-2 font-bold border-2 min-h-[44px]', ageBand === b ? 'bg-teal-600 text-white border-teal-600' : 'bg-white dark:bg-slate-800 border-teal-200 dark:border-slate-600')}>{b}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-bold mb-2">{t('profile_interests')}</legend>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <button type="button" key={i.id} aria-pressed={interests.includes(i.id)} onClick={() => toggle(i.id)} className={cx('rounded-full px-3 py-2 font-bold border-2 min-h-[44px]', interests.includes(i.id) ? 'bg-teal-600 text-white border-teal-600' : 'bg-white dark:bg-slate-800 border-teal-200 dark:border-slate-600')}>
              <span aria-hidden>{i.emoji}</span> {pick(i.label, lang)}
            </button>
          ))}
        </div>
      </fieldset>
      <Field label={`${t('profile_hobbies')} (${t('optional')})`}>
        <div className="flex gap-2"><Input value={hobbies} maxLength={200} onChange={(e) => setHobbies(e.target.value)} /><MicButton onFinal={(x) => setHobbies((h) => (h ? `${h}, ${x}` : x))} /></div>
      </Field>
      <Field label={`${t('profile_about')} (${t('optional')})`}>
        <div className="flex gap-2 items-start"><textarea className={inputCls} rows={3} maxLength={500} value={about} onChange={(e) => setAbout(e.target.value)} /><MicButton onFinal={(x) => setAbout((a) => (a ? `${a} ${x}` : x))} /></div>
      </Field>
      <Notice tone="info">🔒 {t('profile_privacy')}</Notice>
      <Button type="submit" size="lg" className="w-full">{t('save')}</Button>
    </form>
  );
}
