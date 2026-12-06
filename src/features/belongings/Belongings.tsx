import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Mic, Square, Play } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile, store } from '../../store/store';
import type { SavedMemory } from '../../store/types';
import { useT, translate } from '../../i18n';
import { Button, Card, Field, Input, Modal, Notice, PageHeader, EmptyState, inputCls } from '../../components/ui';
import { MicButton, SpeakButton } from '../../components/Voice';
import { searchMemories } from '../../lib/easeContext';
import { recordAudio, saveClip, getClip, deleteClip } from '../../lib/audioStore';
import { uid } from '../../lib/util';
import { toast } from '../../components/Toast';

const QUICK = ['👓 Glasses', '🔑 Keys', '📱 Phone', '👛 Wallet', '📄 Documents', '💊 Medicines', '📺 Remote', '☂️ Umbrella'];

export function VoiceClip({ id }: { id: string }) {
  const { t } = useT();
  return (
    <Button size="sm" variant="soft" onClick={async () => {
      const b = await getClip(id);
      if (!b) return toast.error('Voice note not found on this device.');
      const a = new Audio(URL.createObjectURL(b));
      void a.play();
    }}><Play size={16} /> {t('notes_play')}</Button>
  );
}

export function useRecorder() {
  const [rec, setRec] = useState<null | { stop: () => Promise<Blob> }>(null);
  const start = async () => {
    if (!store.get().settings.micEnabled) { toast.info(translate(store.get().settings.language, 'perm_micOff')); return; }
    try { setRec(await recordAudio()); } catch { toast.error('Microphone not available or permission denied.'); }
  };
  const stop = async () => {
    if (!rec) return null;
    const blob = await rec.stop();
    setRec(null);
    const id = uid('a_');
    await saveClip(id, blob);
    return id;
  };
  return { recording: !!rec, start, stop };
}

function MemoryForm({ existing, onDone }: { existing?: SavedMemory; onDone: () => void }) {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const [item, setItem] = useState(existing?.item || '');
  const [location, setLocation] = useState(existing?.location || '');
  const [note, setNote] = useState(existing?.note || '');
  const [voiceId, setVoiceId] = useState(existing?.voiceNoteId);
  const r = useRecorder();
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!item.trim() || !location.trim()) return toast.error(t('required')); upsert('saved_memories', { id: existing?.id, profileId: existing?.profileId || profile.id, item: item.trim(), location: location.trim(), note: note.trim() || undefined, voiceNoteId: voiceId }); toast.success(t('saved')); onDone(); }}>
      <div className="flex flex-wrap gap-2">{QUICK.map((q) => <button type="button" key={q} onClick={() => setItem(q.split(' ').slice(1).join(' '))} className="rounded-full bg-cream-200 dark:bg-slate-700 px-3 py-1.5 font-bold text-sm">{q}</button>)}</div>
      <Field label={t('bel_item')}><div className="flex gap-2"><Input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Reading glasses" /><MicButton onFinal={setItem} onText={setItem} /></div></Field>
      <Field label={t('bel_location')}><div className="flex gap-2"><Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bedside drawer" /><MicButton onFinal={setLocation} onText={setLocation} /></div></Field>
      <Field label={`${t('notes')} (${t('optional')})`}><textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <div className="flex items-center gap-3">
        {!r.recording ? <Button type="button" variant="secondary" onClick={r.start}><Mic size={18} /> {t('notes_record')}</Button> : <Button type="button" variant="danger" onClick={async () => { const id = await r.stop(); if (id) setVoiceId(id); }}><Square size={18} /> {t('notes_recording')}</Button>}
        {voiceId && <VoiceClip id={voiceId} />}
      </div>
      <Button type="submit" size="lg" className="w-full">{t('bel_add')}</Button>
    </form>
  );
}

export default function Belongings() {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const items = useItems('saved_memories');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<SavedMemory | 'new' | null>(null);
  const results = useMemo(() => (q.trim() ? searchMemories(profile.id, q) : [...items].sort((a, b) => b.updatedAt - a.updatedAt)), [q, items, profile.id]);

  return (
    <div>
      <PageHeader icon="🔍" title={t('bel_title')} actions={<Button size="lg" onClick={() => setEditing('new')}><Plus /> {t('bel_add')}</Button>} />
      <Notice tone="info">{t('bel_note')}</Notice>
      <div className="my-5 flex gap-3 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-500" aria-hidden />
          <input aria-label={t('bel_search')} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('bel_search')} className={`${inputCls} pl-12 text-xl py-4`} />
        </div>
        <MicButton big onFinal={setQ} onText={setQ} />
      </div>
      {q && results.length === 0 && <Notice tone="warn">{t('bel_notFound')}</Notice>}
      {items.length === 0 ? <EmptyState emoji="👓" text={t('nothingYet')} action={<Button onClick={() => setEditing('new')}>{t('bel_add')}</Button>} /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((m) => (
            <Card key={m.id} as="article" className="flex flex-col gap-2">
              <p className="text-2xl font-extrabold">{m.item}</p>
              <p className="text-xl text-teal-800 dark:text-teal-200 font-bold">📍 {m.location}</p>
              {m.note && <p className="text-ink-700 dark:text-slate-300">{m.note}</p>}
              <p className="text-xs text-ink-500">{t('bel_lastUpdated')}: {new Date(m.updatedAt).toLocaleDateString()}</p>
              <div className="flex flex-wrap items-center gap-1 mt-auto">
                <SpeakButton text={`${m.item}: ${m.location}. ${m.note || ''}`} />
                {m.voiceNoteId && <VoiceClip id={m.voiceNoteId} />}
                <span className="flex-1" />
                <button aria-label={`${t('edit')} ${m.item}`} onClick={() => setEditing(m)} className="p-2 rounded-full hover:bg-teal-50 dark:hover:bg-slate-700"><Pencil size={18} /></button>
                <button aria-label={`${t('delete')} ${m.item}`} onClick={() => { remove('saved_memories', m.id); if (m.voiceNoteId) void deleteClip(m.voiceNoteId); toast.success(t('deleted')); }} className="p-2 rounded-full text-red-600 hover:bg-red-50"><Trash2 size={18} /></button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('bel_add') : t('edit')}>
        {editing && <MemoryForm existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
