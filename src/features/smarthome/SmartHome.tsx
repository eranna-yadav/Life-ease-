import { useState } from 'react';
import { Lamp, Fan, Plug, AirVent, DoorClosed, DoorOpen, Speaker, Plus, Trash2, Power } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile } from '../../store/store';
import type { SmartDevice } from '../../store/types';
import { useT } from '../../i18n';
import { Button, Card, Field, Input, Modal, Notice, PageHeader, SimulatedBadge, Select, EmptyState } from '../../components/ui';
import { MicButton } from '../../components/Voice';
import { cx, normalise } from '../../lib/util';
import { toast } from '../../components/Toast';

const ICON = { light: Lamp, fan: Fan, plug: Plug, ac: AirVent, door: DoorClosed, speaker: Speaker };

/** Parses simple voice commands like "turn on bedroom light" (English/Kannada/Hindi keywords). */
export function parseDeviceCommand(text: string, devices: SmartDevice[]) {
  const q = normalise(text);
  const on = /\b(on|start|open|unlock)\b|ಆನ್|ಹಚ್ಚು|चालू|जला|खोल/.test(q);
  const off = /\b(off|stop|close|lock)\b|ಆಫ್|ಆರಿಸು|बंद|बुझा/.test(q);
  if (!on && !off) return null;
  const scored = devices.map((d) => ({ d, s: normalise(`${d.name} ${d.room} ${d.type}`).split(' ').filter((w) => w.length > 2 && q.includes(w)).length })).sort((a, b) => b.s - a.s);
  if (!scored[0] || scored[0].s === 0) return null;
  return { device: scored[0].d, on: on && !off };
}

export default function SmartHome() {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const devices = useItems('smart_devices');
  const [adding, setAdding] = useState(false);
  const [heard, setHeard] = useState('');
  const [f, setF] = useState({ name: '', room: '', type: 'light' as SmartDevice['type'] });
  const set = (d: SmartDevice, patch: Partial<SmartDevice>) => upsert('smart_devices', { ...d, ...patch });
  const rooms = [...new Set(devices.map((d) => d.room))];

  return (
    <div>
      <PageHeader icon="🏡" title={t('sh_title')} actions={<><SimulatedBadge /><Button onClick={() => setAdding(true)}><Plus size={18} /> {t('sh_addDevice')}</Button></>} />
      <Notice tone="warn">{t('sh_simNote')}</Notice>
      <Card className="my-5 flex flex-wrap items-center gap-4">
        <MicButton big onText={setHeard} onFinal={(txt) => {
          setHeard(txt);
          const c = parseDeviceCommand(txt, devices);
          if (!c) return toast.info(`“${txt}” – no matching device`);
          set(c.device, { on: c.on });
          toast.success(`${c.device.name}: ${c.on ? 'ON' : 'OFF'} (${t('simulated')})`);
        }} />
        <div><p className="font-bold">{t('sh_say')}</p><p className="text-ink-500 dark:text-slate-400">{heard && `“${heard}”`}</p></div>
      </Card>
      {devices.length === 0 && (
        <EmptyState emoji="💡" text={t('nothingYet')} action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => setAdding(true)}><Plus size={18} /> {t('sh_addDevice')}</Button>
            <Button variant="secondary" onClick={() => {
              const demo: [string, string, SmartDevice['type'], boolean][] = [['Bedroom light', 'Bedroom', 'light', false], ['Study lamp', 'Bedroom', 'light', true], ['Ceiling fan', 'Living room', 'fan', false]];
              demo.forEach(([name, room, type, on]) => upsert('smart_devices', { profileId: profile.id, name, room, type, on, level: type === 'light' ? 60 : 2, simulated: true }));
            }}>🧪 {t('simulated')}</Button>
          </div>
        } />
      )}
      {rooms.map((room) => (
        <section key={room} className="mb-6">
          <h2 className="font-display text-xl font-extrabold mb-3">{room}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {devices.filter((d) => d.room === room).map((d) => {
              const Icon = d.type === 'door' && d.on ? DoorOpen : ICON[d.type];
              return (
                <Card key={d.id} as="article" className={cx('transition', d.on && 'ring-2 ring-yellow-300 bg-yellow-50/80 dark:bg-yellow-900/20')}>
                  <div className="flex items-center gap-3">
                    <span className={cx('grid h-14 w-14 place-items-center rounded-2xl', d.on ? 'bg-yellow-300 text-ink-900' : 'bg-slate-100 text-slate-500 dark:bg-slate-700')}><Icon size={28} className={d.type === 'fan' && d.on ? 'animate-spin [animation-duration:2s]' : ''} /></span>
                    <div className="flex-1"><p className="font-extrabold text-lg">{d.name}</p><p className="text-sm font-bold" aria-live="polite">{d.type === 'door' ? (d.on ? '🔓 Unlocked' : '🔒 Locked') : d.on ? '● ON' : '○ OFF'}</p></div>
                    <button role="switch" aria-checked={d.on} aria-label={`${d.name} power`} onClick={() => set(d, { on: !d.on })} className={cx('grid h-12 w-12 place-items-center rounded-full', d.on ? 'bg-teal-600 text-white' : 'bg-slate-200 dark:bg-slate-600')}><Power /></button>
                  </div>
                  {(d.type === 'light' || d.type === 'fan') && d.on && (
                    <label className="block mt-4 text-sm font-bold">{d.type === 'light' ? 'Brightness' : 'Speed'}: {d.level}{d.type === 'light' ? '%' : ''}
                      <input type="range" min={d.type === 'light' ? 5 : 1} max={d.type === 'light' ? 100 : 5} value={d.level || 1} onChange={(e) => set(d, { level: Number(e.target.value) })} className="w-full accent-teal-600 h-8" />
                    </label>
                  )}
                  <div className="flex justify-between items-center mt-2"><SimulatedBadge /><button aria-label={`${t('delete')} ${d.name}`} onClick={() => remove('smart_devices', d.id)} className="p-2 text-red-600"><Trash2 size={16} /></button></div>
                </Card>
              );
            })}
          </div>
        </section>
      ))}
      <Modal open={adding} onClose={() => setAdding(false)} title={t('sh_addDevice')}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!f.name || !f.room) return toast.error(t('required')); upsert('smart_devices', { profileId: profile.id, ...f, on: false, level: f.type === 'light' ? 60 : 2, simulated: true }); setAdding(false); setF({ name: '', room: '', type: 'light' }); }}>
          <Field label={t('name')}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label={t('sh_room')}><Input value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} /></Field>
          <Field label={t('reminder_kind')}><Select label="type" value={f.type} onChange={(v) => setF({ ...f, type: v as SmartDevice['type'] })} options={Object.keys(ICON).map((k) => ({ value: k, label: k }))} /></Field>
          <Notice tone="warn">{t('sh_simNote')}</Notice>
          <Button type="submit" className="w-full">{t('add')}</Button>
        </form>
      </Modal>
    </div>
  );
}
