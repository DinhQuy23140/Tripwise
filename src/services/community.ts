import { collection, deleteDoc, doc, getDoc, getDocs, limit, query, setDoc, updateDoc, where } from 'firebase/firestore';

import { fromRemoteTrip, toRemoteTrip, type RemoteTrip } from '@/lib/firestoreTrip';
import type { Activity, Destination, PublicTrip, Review } from '@/lib/types';

import { getDb, getFirebaseAuth } from './firebase';

export type ReportEntry = { id: string; target: string; reason: string; at: number };

export async function loadCatalog(): Promise<{ destinations: Destination[]; activities: Activity[] } | null> {
  const db = getDb();
  if (!db) return null;
  const [destinations, activities] = await Promise.all([getDocs(collection(db, 'destinations')), getDocs(collection(db, 'activities'))]);
  return {
    destinations: destinations.docs.map((item) => item.data() as Destination),
    activities: activities.docs.map((item) => item.data() as Activity),
  };
}

export async function saveRemoteDestination(destination: Destination) {
  const db = getDb();
  if (db) await setDoc(doc(db, 'destinations', destination.id), destination);
}

export async function sendReport(entry: ReportEntry) {
  const db = getDb();
  const uid = getFirebaseAuth()?.currentUser?.uid;
  if (db && uid) await setDoc(doc(db, 'reports', entry.id), { ...entry, ownerId: uid });
}

export async function loadReports(): Promise<ReportEntry[]> {
  const db = getDb();
  if (!db) return [];
  return (await getDocs(query(collection(db, 'reports'), limit(100)))).docs.map((item) => item.data() as ReportEntry);
}

export async function loadReviews(filter: { destinationId: string } | { status: 'pending' }): Promise<Review[]> {
  const db = getDb();
  if (!db) return [];
  const conditions =
    'destinationId' in filter
      ? [where('destinationId', '==', filter.destinationId), where('status', '==', 'visible')]
      : [where('status', '==', 'pending')];
  return (await getDocs(query(collection(db, 'reviews'), ...conditions, limit(50)))).docs.map((item) => item.data() as Review);
}

type RemotePublicTrip = Omit<PublicTrip, 'trip'> & { trip: RemoteTrip };
const fromRemote = (data: RemotePublicTrip): PublicTrip => ({ ...data, trip: fromRemoteTrip(data.trip) });

export async function loadPublicTrips(): Promise<PublicTrip[]> {
  const db = getDb();
  if (!db) return [];
  const visible = query(collection(db, 'publicTrips'), where('status', '==', 'visible'), limit(100));
  return (await getDocs(visible)).docs.map((item) => fromRemote(item.data() as RemotePublicTrip));
}

export async function loadPublicTrip(id: string): Promise<PublicTrip | null> {
  const db = getDb();
  if (!db) return null;
  const found = await getDoc(doc(db, 'publicTrips', id));
  return found.exists() ? fromRemote(found.data() as RemotePublicTrip) : null;
}

export async function publishTrip(item: PublicTrip) {
  const db = getDb();
  if (db) await setDoc(doc(db, 'publicTrips', item.id), { ...item, trip: toRemoteTrip(item.trip) });
}

export async function unpublishTrip(id: string) {
  const db = getDb();
  if (db && getFirebaseAuth()?.currentUser) await deleteDoc(doc(db, 'publicTrips', id));
}

/** Hidden posts leave the library for everyone except administrators. */
export async function hidePublicTrip(id: string) {
  const db = getDb();
  if (db) await updateDoc(doc(db, 'publicTrips', id), { status: 'hidden' });
}

/** One review per person and destination. It stays hidden until an administrator approves it. */
export async function sendReview(destinationId: string, authorName: string, rating: number, text: string) {
  const db = getDb();
  const uid = getFirebaseAuth()?.currentUser?.uid;
  if (!db || !uid) throw new Error('unauthenticated');
  const id = `${destinationId}_${uid}`;
  const review: Review = { id, destinationId, ownerId: uid, authorName, rating, text, status: 'pending', createdAt: Date.now() };
  await setDoc(doc(db, 'reviews', id), review);
}

export async function moderateReview(id: string, approve: boolean) {
  const db = getDb();
  if (!db) return;
  if (approve) await updateDoc(doc(db, 'reviews', id), { status: 'visible' });
  else await deleteDoc(doc(db, 'reviews', id));
}
