import { useEffect, useState } from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as fbSignOut,
  GoogleAuthProvider, signInWithPopup, updateProfile, type User,
} from 'firebase/auth';
import { auth, firebaseConfigured } from './firebase';
import { startSync, stopSync } from './sync';
import { registerPush } from './messaging';

let current: User | null = null;
const listeners = new Set<(u: User | null) => void>();

if (auth) {
  onAuthStateChanged(auth, (u) => {
    current = u;
    listeners.forEach((l) => l(u));
    if (u) {
      void startSync(u.uid);
      void registerPush(u.uid);
    } else stopSync();
  });
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(current);
  useEffect(() => {
    listeners.add(setUser);
    return () => void listeners.delete(setUser);
  }, []);
  return { user, configured: firebaseConfigured };
}

export async function signIn(email: string, password: string) {
  if (!auth) throw new Error('Firebase is not configured.');
  return signInWithEmailAndPassword(auth, email, password);
}
export async function signUp(email: string, password: string, name: string) {
  if (!auth) throw new Error('Firebase is not configured.');
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  return cred;
}
export async function signInGoogle() {
  if (!auth) throw new Error('Firebase is not configured.');
  return signInWithPopup(auth, new GoogleAuthProvider());
}
export const signOut = () => auth && fbSignOut(auth);
export const currentUser = () => current;
