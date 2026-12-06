/* Firebase Cloud Messaging (web push) registration + caregiver alerts. */
import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import { doc, setDoc, arrayUnion } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { app, db, functions, vapidKey, firebaseConfigured } from './firebase';
import { showLocalNotification } from './notify';
import type { AssistanceType } from '../store/types';

export async function registerPush(uid: string) {
  try {
    if (!app || !db || !vapidKey || !(await isSupported())) return false;
    if (Notification.permission !== 'granted') return false;
    const reg = await navigator.serviceWorker.getRegistration();
    const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: reg });
    if (!token) return false;
    await setDoc(doc(db, 'users', uid), { fcmTokens: arrayUnion(token) }, { merge: true });
    onMessage(getMessaging(app), (p) => showLocalNotification(p.notification?.title || 'LIFE-EASE', p.notification?.body || ''));
    return true;
  } catch (e) {
    console.warn('Push registration failed', e);
    return false;
  }
}

export type NotifyResult = { ok: true; delivered: number; attempted: number } | { ok: false; reason: 'not_configured' | 'not_signed_in' | 'offline' | 'error'; message?: string };

/** Ask the backend to alert approved caregivers. Only reports success if FCM delivered. */
export async function notifyCaregivers(type: AssistanceType, profileId: string, message: string, signedIn: boolean): Promise<NotifyResult> {
  if (!firebaseConfigured || !functions) return { ok: false, reason: 'not_configured' };
  if (!signedIn) return { ok: false, reason: 'not_signed_in' };
  if (!navigator.onLine) return { ok: false, reason: 'offline' };
  try {
    const fn = httpsCallable<{ type: string; profileId: string; message: string }, { delivered: number; attempted: number }>(functions, 'notifyCaregivers');
    const res = await fn({ type, profileId, message });
    return { ok: true, ...res.data };
  } catch (e) {
    return { ok: false, reason: 'error', message: (e as Error).message };
  }
}
