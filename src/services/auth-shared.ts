import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';

import { apiPost } from '@/lib/api';
import type { LocaleCode, UserProfile } from '@/lib/types';

import { firebaseEnabled, getFirebaseAuth } from './firebase';

export async function registerEmail(email: string, password: string, name: string): Promise<UserProfile> {
  const auth = getFirebaseAuth();
  if (!auth) {
    return localProfile(email, name);
  }
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: name });
  return profileFromUser(credential.user.uid, email, name);
}

export async function loginEmail(email: string, password: string): Promise<UserProfile> {
  const auth = getFirebaseAuth();
  if (!auth) return localProfile(email, email.split('@')[0] ?? email);
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return profileFromUser(credential.user.uid, credential.user.email ?? email, credential.user.displayName ?? email);
}

export async function loginGooglePopup(): Promise<UserProfile> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('firebase_unconfigured');
  const credential = await signInWithPopup(auth, new GoogleAuthProvider());
  return profileFromUser(
    credential.user.uid,
    credential.user.email ?? '',
    credential.user.displayName ?? credential.user.email ?? 'Google',
  );
}

export async function resetPassword(email: string) {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await sendPasswordResetEmail(auth, email);
}

export async function logoutAuth() {
  const auth = getFirebaseAuth();
  if (auth) await signOut(auth);
}

export async function sendOtp(locale: LocaleCode) {
  const token = await getFirebaseAuth()?.currentUser?.getIdToken();
  return apiPost<{ ok: boolean }>('/api/otp/send', { locale }, token);
}

export async function verifyOtp(code: string) {
  const current = getFirebaseAuth()?.currentUser;
  const result = await apiPost<{ ok: boolean }>('/api/otp/verify', { code }, await current?.getIdToken());
  await current?.getIdToken(true);
  return result;
}

function localProfile(email: string, name: string): UserProfile {
  return {
    uid: `local-${email}`,
    name,
    email,
    locale: 'vi',
    theme: 'system',
    interests: [],
    homeBase: '',
    avatarUrl: null,
  };
}

function profileFromUser(uid: string, email: string, name: string): UserProfile {
  return {
    uid,
    name,
    email,
    locale: 'vi',
    theme: 'system',
    interests: [],
    homeBase: '',
    avatarUrl: null,
  };
}

export { firebaseEnabled };
