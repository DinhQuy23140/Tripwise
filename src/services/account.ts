import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

import { apiPost } from '@/lib/api';
import type { TripRole, UserProfile } from '@/lib/types';

import { getDb, getFirebaseAuth } from './firebase';

async function token(): Promise<string | undefined> {
  return getFirebaseAuth()?.currentUser?.getIdToken();
}

export async function sendInvite(tripId: string, email: string, role: TripRole) {
  await apiPost('/api/invites', { tripId, email, role }, await token());
}

export async function acceptInvites() {
  await apiPost('/api/invites/accept', {}, await token());
}

export async function loadRemoteProfile(uid: string): Promise<Partial<UserProfile> | null> {
  const db = getDb();
  if (!db) return null;
  const found = await getDoc(doc(db, 'users', uid));
  return found.exists() ? (found.data() as Partial<UserProfile>) : null;
}

export async function saveRemoteProfile(profile: UserProfile) {
  const db = getDb();
  if (!db || getFirebaseAuth()?.currentUser?.uid !== profile.uid) return;
  await setDoc(doc(db, 'users', profile.uid), profile, { merge: true });
}

export async function loadRemoteFavorites(uid: string): Promise<string[]> {
  const db = getDb();
  return db ? (await getDocs(collection(db, 'users', uid, 'favorites'))).docs.map((item) => item.id) : [];
}

export async function saveRemoteFavorite(id: string, on: boolean) {
  const db = getDb();
  const uid = getFirebaseAuth()?.currentUser?.uid;
  if (!db || !uid) return;
  const target = doc(db, 'users', uid, 'favorites', id);
  if (on) await setDoc(target, { at: Date.now() });
  else await deleteDoc(target);
}

export async function deleteRemoteAccount() {
  await apiPost('/api/account/delete', {}, await token());
}

export async function saveRemoteConsent(event: { id: string; purpose: string; granted: boolean; version: string; at: number }) {
  const db = getDb();
  const uid = getFirebaseAuth()?.currentUser?.uid;
  if (!db || !uid) return;
  await setDoc(doc(db, 'consents', uid, 'events', event.id), event);
}
