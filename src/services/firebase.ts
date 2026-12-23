import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';

import { createAuth } from './auth-instance';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseEnabled = Boolean(config.apiKey && config.projectId && config.appId);

let app: FirebaseApp | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!firebaseEnabled) return null;
  if (!app) {
    app = getApps()[0] ?? initializeApp(config);
  }
  return app;
}

let auth: Auth | null = null;

export function getFirebaseAuth(): Auth | null {
  const current = getFirebaseApp();
  if (!current) return null;
  auth ??= createAuth(current);
  return auth;
}

let db: Firestore | null = null;

export function getDb(): Firestore | null {
  const current = getFirebaseApp();
  if (!current) return null;
  // Browsers keep an offline copy in IndexedDB. Native has none, so the app store's own copy covers it.
  db ??=
    typeof indexedDB === 'undefined'
      ? getFirestore(current)
      : initializeFirestore(current, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  return db;
}
