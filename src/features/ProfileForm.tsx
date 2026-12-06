import { useState } from 'react';
import { Button, Field, Input, Select } from '../components/ui';
import { useT, LANGUAGES } from '../i18n';
import { saveProfile, useAppState } from '../store/store';
import type { Lang, Mode, Profile } from '../store/types';
import { starterFor, sameHousehold } from '../store/seed';
import { toast } from '../components/Toast';
import { cx } from '../lib/util';

const AVATARS: Record<Mode, string[]> = {
  kids: ['🦁', '🐼', '🦄', '🐯', '🐸', '🐵', '🦊', '🐰', '🚀', '⚽'],
  elderly: ['👵', '👴', '🧓', '🌸', '🌻', '🪷', '🕊️', '🌿'],
  caregiver: ['👩', '👨', '🧑', '👩‍⚕️', '👨‍👩‍👧', '💚'],
};

export function ProfileForm({ initialMode = 'kids', onDone, existing }: { initialMode?: Mode; onDone: (p: Profile) => void; existing?: Profile }) {
  const { t, lang } = useT();
  // Guardians come from the same household: demo kids pick demo caregivers, your own kids pick your own caregivers.
  const household = existing?.id || '';
  const caregivers = useAppState((s) => s.profiles.filter((p) => p.mode === 'caregiver' && sameHousehold(p.id, household)));
  const [name, setName] = useState(existing?.name || '');
  const [mode, setMode] = useState<Mode>(existing?.mode || initialMode);
  const [avatar, setAvatar] = useState(existing?.avatar || AVATARS[initialMode][0]);
  const [language, setLanguage] = useState<Lang>(existing?.language || lang);
  const [guardianId, setGuardianId] = useState(existing?.guardianId || caregivers[0]?.id || '');
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr(t('required'));
    const p = saveProfile({ id: existing?.id, name: name.trim(), mode, avatar, language, guardianId: mode === 'kids' ? guardianId || undefined : undefined, ageGroup: mode === 'kids' ? 'child' : mode === 'elderly' ? 'senior' : 'adult' });
    if (!existing) starterFor(p);
    toast.success(t('profile_created'));
    onDone(p);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label={t('profile_name')}>
        <Input value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} autoFocus aria-invalid={!!err} />
        {err && <span role="alert" className="text-red-600 text-sm font-bold">{err}</span>}
      </Field>
      <fieldset>
        <legend className="font-bold mb-2">{t('profile_mode')}</legend>
        <div className="grid grid-cols-3 gap-2">
          {(['kids', 'elderly', 'caregiver'] as Mode[]).map((m) => (
            <button type="button" key={m} onClick={() => { setMode(m); setAvatar(AVATARS[m][0]); }} aria-pressed={mode === m} className={cx('rounded-2xl border-2 p-3 font-bold text-sm min-h-[56px]', mode === m ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/40' : 'border-teal-100 dark:border-slate-600')}>
              {m === 'kids' ? `🧒 ${t('nav_kids')}` : m === 'elderly' ? `👵 ${t('nav_elderly')}` : `🤝 ${t('nav_family')}`}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-bold mb-2">{t('profile_avatar')}</legend>
        <div className="flex flex-wrap gap-2">
          {AVATARS[mode].map((a) => (
            <button type="button" key={a} onClick={() => setAvatar(a)} aria-pressed={avatar === a} aria-label={a} className={cx('h-14 w-14 rounded-2xl text-3xl border-2', avatar === a ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/40' : 'border-transparent bg-white dark:bg-slate-800')}>{a}</button>
          ))}
        </div>
      </fieldset>
      <Field label={t('profile_language')}>
        <Select label={t('profile_language')} value={language} onChange={(v) => setLanguage(v as Lang)} options={LANGUAGES.map((l) => ({ value: l.code, label: `${l.native} (${l.label})` }))} />
      </Field>
      {mode === 'kids' && caregivers.length > 0 && (
        <Field label={t('profile_guardian')}>
          <Select label={t('profile_guardian')} value={guardianId} onChange={setGuardianId} options={caregivers.map((c) => ({ value: c.id, label: c.name }))} />
        </Field>
      )}
      <Button type="submit" size="lg" className="w-full">{t('save')}</Button>
    </form>
  );
}
