import { useState } from 'react';
import { Sparkles, Droplets } from 'lucide-react';
import { useItems, upsert, useActiveProfile } from '../../store/store';
import type { FoodPreference, MealSlot } from '../../store/types';
import { useT, speechLang } from '../../i18n';
import { Button, Card, Field, Input, Modal, Notice, PageHeader, Select, Toggle } from '../../components/ui';
import { DISHES, dishById, dishAllowed, suggestWeek, ALLERGENS } from '../../data/foods';
import { logActivity, computeProgress } from '../../lib/activity';
import { cx } from '../../lib/util';
import { toast } from '../../components/Toast';

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export default function FoodPlanner() {
  const { t, p, lang } = useT();
  const profile = useActiveProfile()!;
  const prefs = useItems('food_preferences');
  useItems('activity_logs');
  const pref: FoodPreference = prefs[0] || ({ id: undefined, profileId: profile.id, vegetarian: true, eggetarian: false, allergies: [], dislikes: [], region: 'any', plan: {}, waterGoal: 8 } as unknown as FoodPreference);
  const [day, setDay] = useState(new Date().getDay());
  const [pickFor, setPickFor] = useState<MealSlot | null>(null);
  const [editPrefs, setEditPrefs] = useState(false);
  const save = (patch: Partial<FoodPreference>) => upsert('food_preferences', { ...pref, ...patch, profileId: profile.id });
  const water = computeProgress(profile.id).waterToday;
  const dayNames = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + i); return d.toLocaleDateString(speechLang(lang), { weekday: 'short' }); });
  const plan = pref.plan[String(day)] || {};
  const missingGroups = (() => {
    const tags = new Set(SLOTS.flatMap((s) => dishById(plan[s])?.tags || []));
    return ['protein', 'veg', 'fruit'].filter((x) => !tags.has(x) && !(x === 'veg' && tags.has('fibre')));
  })();

  return (
    <div>
      <PageHeader icon="🍛" title={t('food_title')} actions={<><Button variant="secondary" onClick={() => setEditPrefs(true)}>⚙️ {t('food_prefs')}</Button><Button onClick={() => { save({ plan: suggestWeek(pref) }); toast.success(t('saved')); }}><Sparkles size={18} /> {t('food_suggest')}</Button></>} />
      <Notice tone="safety">{t('food_note')}</Notice>
      <div className="flex gap-2 my-5 overflow-x-auto pb-1" role="tablist">
        {dayNames.map((n, i) => <button key={i} role="tab" aria-selected={day === i} onClick={() => setDay(i)} className={cx('rounded-2xl px-4 py-2 font-bold min-w-[64px] min-h-[48px]', day === i ? 'bg-teal-600 text-white' : 'bg-white dark:bg-slate-800 border border-teal-100 dark:border-slate-700', i === new Date().getDay() && day !== i && 'ring-2 ring-teal-300')}>{n}</button>)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SLOTS.map((slot) => {
          const d = dishById(plan[slot]);
          return (
            <Card key={slot} as="article" className="flex flex-col">
              <p className="text-sm font-extrabold uppercase tracking-wide text-teal-700 dark:text-teal-300">{t(`food_${slot}` as 'food_lunch')}</p>
              <div className="flex-1 grid place-items-center text-center py-4">
                {d ? <><span className="text-6xl" aria-hidden>{d.emoji}</span><p className="font-extrabold text-lg mt-2">{p(d.name)}</p><p className="text-xs text-ink-500 dark:text-slate-400">{d.tags.join(' · ')}{d.contains.length ? ` · ${t('food_avoid')}: ${d.contains.join(', ')}` : ''}</p></> : <span className="text-ink-500">—</span>}
              </div>
              <Button variant="soft" size="sm" onClick={() => setPickFor(slot)}>{t('food_choose')}</Button>
            </Card>
          );
        })}
      </div>
      {missingGroups.length > 0 && Object.keys(plan).length > 0 && <Notice tone="info">💡 Balance tip: today could include more {missingGroups.join(', ')} (for example dal, sprouts, sabzi or a seasonal fruit).</Notice>}
      <Card className="mt-6 flex flex-wrap items-center gap-4">
        <Droplets className="text-sky-500" size={32} />
        <div className="flex-1"><p className="font-extrabold">{t('food_water')}: {water}/{pref.waterGoal}</p><div className="h-3 rounded-full bg-sky-100 dark:bg-slate-700 mt-1 overflow-hidden"><div className="h-full bg-sky-500" style={{ width: `${Math.min(100, (water / pref.waterGoal) * 100)}%` }} /></div></div>
        <Button onClick={() => { logActivity(profile.id, 'water', 'Glass of water'); toast.success('💧 +1'); }}>+1 💧</Button>
      </Card>
      <Modal open={!!pickFor} onClose={() => setPickFor(null)} title={pickFor ? `${t('food_choose')} – ${t(`food_${pickFor}` as 'food_lunch')}` : ''} wide>
        {pickFor && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DISHES.filter((d) => d.slots.includes(pickFor)).map((d) => {
              const ok = dishAllowed(d, pref);
              return (
                <button key={d.id} disabled={!ok} onClick={() => { save({ plan: { ...pref.plan, [day]: { ...plan, [pickFor]: d.id } } }); setPickFor(null); }} className={cx('flex items-center gap-3 rounded-2xl border-2 p-3 text-left', ok ? 'border-teal-100 hover:border-teal-400 dark:border-slate-600' : 'opacity-40 border-dashed')}>
                  <span className="text-3xl" aria-hidden>{d.emoji}</span>
                  <span><b>{p(d.name)}</b><br /><span className="text-xs">{d.veg ? '🟢 veg' : '🔴 non-veg'} · {d.region}{!ok && ' · not matching your preferences'}</span></span>
                </button>
              );
            })}
          </div>
        )}
      </Modal>
      <Modal open={editPrefs} onClose={() => setEditPrefs(false)} title={t('food_prefs')}>
        <PrefForm pref={pref} onSave={(x) => { save(x); setEditPrefs(false); toast.success(t('saved')); }} />
      </Modal>
    </div>
  );
}

function PrefForm({ pref, onSave }: { pref: FoodPreference; onSave: (p: Partial<FoodPreference>) => void }) {
  const { t } = useT();
  const [f, setF] = useState({ vegetarian: pref.vegetarian, eggetarian: pref.eggetarian, allergies: pref.allergies, dislikes: pref.dislikes.join(', '), region: pref.region, waterGoal: pref.waterGoal });
  return (
    <div className="space-y-3">
      <Toggle label={t('food_veg')} checked={f.vegetarian} onChange={(v) => setF({ ...f, vegetarian: v })} />
      {f.vegetarian && <Toggle label={t('food_egg')} checked={f.eggetarian} onChange={(v) => setF({ ...f, eggetarian: v })} />}
      <fieldset><legend className="font-bold mb-2">{t('food_allergies').split('(')[0]}</legend>
        <div className="flex flex-wrap gap-2">{ALLERGENS.map((a) => <button type="button" key={a} aria-pressed={f.allergies.includes(a)} onClick={() => setF({ ...f, allergies: f.allergies.includes(a) ? f.allergies.filter((x) => x !== a) : [...f.allergies, a] })} className={cx('rounded-full px-3 py-1.5 font-bold border-2 text-sm', f.allergies.includes(a) ? 'bg-red-500 border-red-500 text-white' : 'border-teal-200')}>{a}</button>)}</div>
      </fieldset>
      <Field label="Dislikes (comma separated)"><Input value={f.dislikes} onChange={(e) => setF({ ...f, dislikes: e.target.value })} /></Field>
      <Field label={t('food_region')}><Select label={t('food_region')} value={f.region} onChange={(v) => setF({ ...f, region: v as typeof f.region })} options={(['any', 'south', 'north', 'east', 'west'] as const).map((r) => ({ value: r, label: t(`region_${r}`) }))} /></Field>
      <fieldset>
        <legend className="font-bold mb-2">Water goal (glasses/day)</legend>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Fewer glasses" disabled={f.waterGoal <= 1} onClick={() => setF({ ...f, waterGoal: Math.max(1, f.waterGoal - 1) })} className="grid h-12 w-12 place-items-center rounded-full border-2 border-teal-300 bg-white dark:bg-slate-800 text-2xl font-extrabold text-teal-800 dark:text-teal-100 disabled:opacity-40 focus-visible:ring-4 focus-visible:ring-teal-300">−</button>
          <output aria-live="polite" className="min-w-[5.5rem] text-center text-2xl font-extrabold">{f.waterGoal} 💧</output>
          <button type="button" aria-label="More glasses" disabled={f.waterGoal >= 15} onClick={() => setF({ ...f, waterGoal: Math.min(15, f.waterGoal + 1) })} className="grid h-12 w-12 place-items-center rounded-full border-2 border-teal-300 bg-white dark:bg-slate-800 text-2xl font-extrabold text-teal-800 dark:text-teal-100 disabled:opacity-40 focus-visible:ring-4 focus-visible:ring-teal-300">+</button>
        </div>
        <p className="text-sm text-ink-500 dark:text-slate-400 mt-1">Choose 1–15. Follow your doctor's advice if you have been told to limit fluids.</p>
      </fieldset>
      <Button className="w-full" onClick={() => onSave({ ...f, dislikes: f.dislikes.split(',').map((x) => x.trim()).filter(Boolean) })}>{t('save')}</Button>
    </div>
  );
}
