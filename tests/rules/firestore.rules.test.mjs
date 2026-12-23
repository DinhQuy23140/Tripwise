import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';

const projectId = 'tripwise-rules';
let env;

async function setup() {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 },
  });
}

async function seedTrip() {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'trips/trip-a'), {
      ownerId: 'user-a',
      memberIds: ['user-a', 'user-viewer', 'user-editor'],
      roles: { 'user-a': 'owner', 'user-viewer': 'viewer', 'user-editor': 'editor' },
    });
    await setDoc(doc(db, 'publicTrips/hidden'), { status: 'hidden', ownerId: 'user-a' });
    await setDoc(doc(db, 'shares/share-a'), { ownerId: 'user-a', expiresAt: null });
  });
}

async function run() {
  await setup();
  await seedTrip();
  const stranger = env.unauthenticatedContext().firestore();
  const owner = env.authenticatedContext('user-a', { email_verified: true }).firestore();
  const viewer = env.authenticatedContext('user-viewer', { email_verified: true }).firestore();
  const other = env.authenticatedContext('user-b', { email_verified: true }).firestore();

  await assertFails(getDoc(doc(stranger, 'trips/trip-a')));
  await assertFails(setDoc(doc(viewer, 'trips/trip-a'), { ownerId: 'user-a' }, { merge: true }));
  await assertFails(getDoc(doc(stranger, 'publicTrips/hidden')));
  await assertSucceeds(getDoc(doc(owner, 'trips/trip-a')));
  await assertSucceeds(setDoc(doc(owner, 'users/user-a'), { name: 'A' }));
  await assertFails(getDoc(doc(other, 'users/user-a')));

  const editor = env.authenticatedContext('user-editor', { email_verified: true }).firestore();
  await assertSucceeds(setDoc(doc(editor, 'trips/trip-a'), { title: 'Edited' }, { merge: true }));
  await assertFails(setDoc(doc(editor, 'trips/trip-a'), { ownerId: 'user-editor' }, { merge: true }));
  await assertFails(setDoc(doc(editor, 'trips/trip-a'), { roles: { 'user-editor': 'owner' } }, { merge: true }));
  await assertFails(deleteDoc(doc(editor, 'trips/trip-a')));
  await assertSucceeds(setDoc(doc(editor, 'trips/trip-a/expenses/e1'), { amount: 1 }));
  await assertSucceeds(getDoc(doc(viewer, 'trips/trip-a/expenses/e1')));
  await assertFails(setDoc(doc(viewer, 'trips/trip-a/expenses/e2'), { amount: 1 }));
  await assertSucceeds(getDoc(doc(stranger, 'shares/share-a')));
  await assertFails(getDocs(collection(stranger, 'shares')));

  const admin = env.authenticatedContext('user-admin', { email_verified: true, admin: true }).firestore();
  const unverified = env.authenticatedContext('user-new', { email_verified: false }).firestore();
  const review = (uid, patch = {}) => ({ destinationId: 'hue', ownerId: uid, rating: 5, text: 'ok', status: 'pending', ...patch });
  await assertSucceeds(setDoc(doc(other, 'reviews/hue_user-b'), review('user-b')));
  await assertFails(setDoc(doc(unverified, 'reviews/hue_user-new'), review('user-new')));
  await assertFails(setDoc(doc(viewer, 'reviews/hue_user-viewer'), review('user-viewer', { status: 'visible' })));
  await assertFails(setDoc(doc(viewer, 'reviews/hue_user-viewer'), review('user-viewer', { rating: 9 })));
  await assertFails(setDoc(doc(viewer, 'reviews/hue_second'), review('user-viewer')));
  await assertFails(getDoc(doc(stranger, 'reviews/hue_user-b')));
  await assertFails(setDoc(doc(other, 'reviews/hue_user-b'), { status: 'visible' }, { merge: true }));
  await assertSucceeds(setDoc(doc(admin, 'reviews/hue_user-b'), { status: 'visible' }, { merge: true }));
  await assertSucceeds(getDoc(doc(stranger, 'reviews/hue_user-b')));
  await assertFails(setDoc(doc(owner, 'destinations/x'), { id: 'x' }));
  await assertSucceeds(setDoc(doc(admin, 'destinations/x'), { id: 'x' }));
  await assertSucceeds(setDoc(doc(other, 'reports/r1'), { ownerId: 'user-b', reason: 'x' }));
  await assertFails(getDoc(doc(other, 'reports/r1')));
  await assertSucceeds(getDoc(doc(admin, 'reports/r1')));
  const post = (uid, patch = {}) => ({ ownerId: uid, status: 'visible', title: 'x', ...patch });
  await assertFails(setDoc(doc(other, 'publicTrips/p1'), post('user-b')));
  await assertFails(setDoc(doc(other, 'config/library'), { enabled: true }));
  await assertSucceeds(setDoc(doc(admin, 'config/library'), { enabled: true }));
  await assertSucceeds(setDoc(doc(other, 'publicTrips/p1'), post('user-b')));
  await assertFails(setDoc(doc(unverified, 'publicTrips/p2'), post('user-new')));
  await assertFails(setDoc(doc(viewer, 'publicTrips/p3'), post('user-b')));
  await assertSucceeds(getDoc(doc(stranger, 'publicTrips/p1')));
  await assertSucceeds(getDocs(query(collection(stranger, 'publicTrips'), where('status', '==', 'visible'))));
  await assertFails(getDocs(collection(stranger, 'publicTrips')));
  await assertSucceeds(setDoc(doc(other, 'publicTrips/p1'), post('user-b', { title: 'new' })));
  await assertFails(setDoc(doc(owner, 'publicTrips/p1'), { title: 'stolen' }, { merge: true }));
  await assertFails(setDoc(doc(admin, 'publicTrips/p1'), { title: 'edited' }, { merge: true }));
  await assertSucceeds(setDoc(doc(admin, 'publicTrips/p1'), { status: 'hidden' }, { merge: true }));
  await assertFails(getDoc(doc(stranger, 'publicTrips/p1')));
  await assertFails(setDoc(doc(other, 'publicTrips/p1'), { status: 'visible' }, { merge: true }));
  await assertFails(deleteDoc(doc(other, 'publicTrips/p1')));
  await assertFails(getDoc(doc(other, 'aiUsage/user-b_2026-12-23')));
  await env.cleanup();
  console.log('Firestore rules checks passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
