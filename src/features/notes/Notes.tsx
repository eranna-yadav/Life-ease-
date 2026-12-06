import { useState } from 'react';
import { Plus, Trash2, Mic, Square, Pencil } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile } from '../../store/store';
import type { Note } from '../../store/types';
import { useT } from '../../i18n';
import { Button, Card, Field, Input, Modal, PageHeader, Toggle, EmptyState, inputCls } from '../../components/ui';
import { MicButton, SpeakButton } from '../../components/Voice';
import { useRecorder, VoiceClip } from '../belongings/Belongings';
import { deleteClip } from '../../lib/audioStore';
import { toast } from '../../components/Toast';

function NoteForm({ existing, onDone }: { existing?: Note; onDone: () => void }) {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const [title, setTitle] = useState(existing?.title || '');
  const [body, setBody] = useState(existing?.body || '');
  const [share, setShare] = useState(existing?.shareWithFamily || false);
  const [voiceId, setVoiceId] = useState(existing?.voiceNoteId);
  const r = useRecorder();
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!title.trim() && !body.trim() && !voiceId) return toast.error(t('required')); upsert('notes', { id: existing?.id, profileId: existing?.profileId || profile.id, title: title.trim() || new Date().toLocaleString(), body, voiceNoteId: voiceId, shareWithFamily: share }); toast.success(t('saved')); onDone(); }}>
      <Field label={t('title')}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label={t('notes')}><div className="flex gap-2"><textarea rows={5} className={inputCls} value={body} onChange={(e) => setBody(e.target.value)} /><MicButton onFinal={(v) => setBody((b) => `${b} ${v}`.trim())} /></div></Field>
      <div className="flex items-center gap-3">
        {!r.recording ? <Button type="button" variant="secondary" onClick={r.start}><Mic size={18} /> {t('notes_record')}</Button> : <Button type="button" variant="danger" onClick={async () => { const id = await r.stop(); if (id) setVoiceId(id); }}><Square size={18} /> {t('notes_recording')}</Button>}
        {voiceId && <VoiceClip id={voiceId} />}
      </div>
      <Toggle label={t('mood_share')} description="Shared only with family members you granted “Selected notes”." checked={share} onChange={setShare} />
      <Button type="submit" size="lg" className="w-full">{t('save')}</Button>
    </form>
  );
}

export default function Notes() {
  const { t } = useT();
  const notes = useItems('notes').sort((a, b) => b.updatedAt - a.updatedAt);
  const [editing, setEditing] = useState<Note | 'new' | null>(null);
  return (
    <div>
      <PageHeader icon="📝" title={t('notes_title')} actions={<Button onClick={() => setEditing('new')}><Plus size={18} /> {t('notes_new')}</Button>} />
      {notes.length === 0 ? <EmptyState emoji="🗒️" text={t('nothingYet')} action={<Button onClick={() => setEditing('new')}>{t('notes_new')}</Button>} /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {notes.map((n) => (
            <Card key={n.id} as="article" className="bg-cream-50 dark:bg-slate-800 flex flex-col gap-2">
              <p className="font-extrabold text-lg">{n.title}{n.shareWithFamily && ' 👪'}</p>
              <p className="whitespace-pre-wrap text-ink-700 dark:text-slate-300 flex-1">{n.body}</p>
              <div className="flex items-center gap-1">
                {n.body && <SpeakButton text={`${n.title}. ${n.body}`} />}
                {n.voiceNoteId && <VoiceClip id={n.voiceNoteId} />}
                <span className="flex-1" />
                <button aria-label={t('edit')} onClick={() => setEditing(n)} className="p-2"><Pencil size={18} /></button>
                <button aria-label={t('delete')} onClick={() => { remove('notes', n.id); if (n.voiceNoteId) void deleteClip(n.voiceNoteId); }} className="p-2 text-red-600"><Trash2 size={18} /></button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('notes_new') : t('edit')}>
        {editing && <NoteForm existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
