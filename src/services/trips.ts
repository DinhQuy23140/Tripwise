import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, setDoc, where } from 'firebase/firestore';

import { fromRemoteTrip, toRemoteTrip, type RemoteTrip } from '@/lib/firestoreTrip';
import type { ShareSnapshot, Trip } from '@/lib/types';

import { getDb, getFirebaseAuth } from './firebase';

/** Guests keep trips on the device; signed-in users also sync them. */
function signedInDb() {
  return getFirebaseAuth()?.currentUser ? getDb() : null;
}

export async function saveRemoteTrip(trip: Trip) {
  const db = signedInDb();
  if (!db) return;
  await setDoc(doc(db, 'trips', trip.id), toRemoteTrip(trip));
}

export async function deleteRemoteTrip(tripId: string) {
  const db = signedInDb();
  if (!db) return;
  await deleteDoc(doc(db, 'trips', tripId));
}

export async function loadMyTrips(uid: string): Promise<Trip[]> {
  const db = signedInDb();
  if (!db) return [];
  const snapshot = await getDocs(query(collection(db, 'trips'), where('memberIds', 'array-contains', uid)));
  return snapshot.docs.map((item) => fromRemoteTrip(item.data() as RemoteTrip));
}

export function subscribeTrip(tripId: string, onChange: (trip: Trip) => void) {
  const db = signedInDb();
  if (!db) return () => undefined;
  return onSnapshot(
    doc(db, 'trips', tripId),
    (snapshot) => {
      if (snapshot.exists() && !snapshot.metadata.hasPendingWrites) onChange(fromRemoteTrip(snapshot.data() as RemoteTrip));
    },
    () => undefined,
  );
}

export async function saveRemoteShare(share: ShareSnapshot) {
  const db = signedInDb();
  if (!db) return;
  await setDoc(doc(db, 'shares', share.id), { ...share, trip: toRemoteTrip(share.trip) });
}

export async function deleteRemoteShare(shareId: string) {
  const db = signedInDb();
  if (db) await deleteDoc(doc(db, 'shares', shareId));
}

export async function loadRemoteShare(shareId: string): Promise<ShareSnapshot | null> {
  const db = getDb();
  if (!db) return null;
  const snapshot = await getDoc(doc(db, 'shares', shareId));
  if (!snapshot.exists()) return null;
  const data = snapshot.data() as Omit<ShareSnapshot, 'trip'> & { trip: RemoteTrip };
  return { ...data, trip: fromRemoteTrip(data.trip) };
}
