/* Voice notes are stored as audio blobs in IndexedDB (on-device, works offline).
 * When Firebase is configured they are also uploaded to Firebase Storage. */
const DB = 'life-ease-audio';
const STORE = 'clips';

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export async function saveClip(id: string, blob: Blob) {
  void uploadClip(id, blob);
  const db = await open();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(blob, id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

export async function getClip(id: string): Promise<Blob | undefined> {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readonly');
    const r = tx.objectStore(STORE).get(id);
    r.onsuccess = () => res(r.result as Blob | undefined);
    r.onerror = () => rej(r.error);
  });
}

export async function deleteClip(id: string) {
  const db = await open();
  db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id);
}

export async function recordAudio(): Promise<{ stop: () => Promise<Blob> }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.start();
  return {
    stop: () =>
      new Promise((res) => {
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          res(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
        };
        rec.stop();
      }),
  };
}

/** Back up a voice note to Firebase Storage (private path) when signed in. */
async function uploadClip(id: string, blob: Blob) {
  try {
    const [{ storage }, { currentUser }, { ref, uploadBytes }] = await Promise.all([import('./firebase'), import('./auth'), import('firebase/storage')]);
    const u = currentUser();
    if (!storage || !u) return;
    await uploadBytes(ref(storage, `users/${u.uid}/voice/${id}`), blob, { contentType: blob.type || 'audio/webm' });
  } catch (e) {
    console.warn('Voice note upload skipped', e);
  }
}
