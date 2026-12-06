import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useItems, upsert, remove, useActiveProfile } from '../../store/store';
import type { TrustedContact } from '../../store/types';
import { useT } from '../../i18n';
import { Button, Card, Field, Input, Modal, PageHeader, Toggle, EmptyState, Notice } from '../../components/ui';
import { CallButton } from '../../components/CallButton';
import { toast } from '../../components/Toast';

function ContactForm({ existing, onDone }: { existing?: TrustedContact; onDone: () => void }) {
  const { t } = useT();
  const profile = useActiveProfile()!;
  const [f, setF] = useState({ name: existing?.name || '', relation: existing?.relation || '', phone: existing?.phone || '', notifyOnSOS: existing?.notifyOnSOS ?? true, notifyOnMissedCheckin: existing?.notifyOnMissedCheckin ?? true, isEmergencyService: existing?.isEmergencyService ?? false });
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      if (!f.name.trim() || !/^\+?[0-9 ()-]{3,20}$/.test(f.phone.trim())) return toast.error(`${t('required')} (${t('contacts_phone')})`);
      upsert('trusted_contacts', { id: existing?.id, profileId: existing?.profileId || profile.id, ...f, name: f.name.trim(), phone: f.phone.trim() });
      toast.success(t('saved')); onDone();
    }}>
      <Field label={t('name')}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label={t('contacts_relation')}><Input value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })} placeholder="Mother, Son, Neighbour…" /></Field>
      <Field label={t('contacts_phone')}><Input type="tel" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+91 98xxxxxxxx" /></Field>
      <Toggle label={t('contacts_notifySOS')} description="Push alerts reach this person only if they use LIFE-EASE and are an approved family member." checked={f.notifyOnSOS} onChange={(v) => setF({ ...f, notifyOnSOS: v })} />
      <Toggle label={t('contacts_notifyMissed')} checked={f.notifyOnMissedCheckin} onChange={(v) => setF({ ...f, notifyOnMissedCheckin: v })} />
      <Toggle label="Emergency service number" checked={f.isEmergencyService} onChange={(v) => setF({ ...f, isEmergencyService: v })} />
      <Button type="submit" size="lg" className="w-full">{t('save')}</Button>
    </form>
  );
}

export default function Contacts() {
  const { t } = useT();
  const contacts = useItems('trusted_contacts');
  const [editing, setEditing] = useState<TrustedContact | 'new' | null>(null);
  return (
    <div>
      <PageHeader icon="📞" title={t('contacts_title')} actions={<Button onClick={() => setEditing('new')}><Plus size={18} /> {t('contacts_add')}</Button>} />
      <Notice tone="info">Contacts are stored on this device and available offline. Calls always ask for confirmation first.</Notice>
      {contacts.length === 0 ? <EmptyState emoji="📇" text={t('sos_noContacts')} action={<Button onClick={() => setEditing('new')}>{t('contacts_add')}</Button>} /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
          {contacts.map((c) => (
            <Card key={c.id} as="article" className="space-y-2">
              <CallButton contact={c} big />
              <p className="text-sm text-ink-500 dark:text-slate-400">{c.phone}{c.notifyOnSOS && ' · 🆘'}{c.notifyOnMissedCheckin && ' · 🏠'}</p>
              <div className="flex justify-end gap-1">
                <button aria-label={`${t('edit')} ${c.name}`} onClick={() => setEditing(c)} className="p-2"><Pencil size={18} /></button>
                <button aria-label={`${t('delete')} ${c.name}`} onClick={() => { remove('trusted_contacts', c.id); toast.success(t('deleted')); }} className="p-2 text-red-600"><Trash2 size={18} /></button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('contacts_add') : t('edit')}>
        {editing && <ContactForm existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
