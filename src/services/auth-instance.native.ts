import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FirebaseApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';

// Exported only by the React Native build of firebase/auth, so the shared types do not list it.
const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => firebaseAuth.Persistence;
};

/** Keeps the session after the app restarts. */
export function createAuth(app: FirebaseApp): firebaseAuth.Auth {
  return firebaseAuth.initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}
