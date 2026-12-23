import { createRequire } from 'node:module';
import { join } from 'node:path';

// firebase-admin breaks when Metro bundles it (circular CommonJS modules), so Node loads it at runtime.
// `api/index.js` references the same modules so Vercel includes them in the function.
const nodeRequire = createRequire(join(process.cwd(), 'package.json'));
const load = <T>(name: string) => nodeRequire(name) as T;

export function adminReady(): boolean {
  return Boolean(
    process.env.FIREBASE_ADMIN_PROJECT_ID &&
      process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
      process.env.FIREBASE_ADMIN_PRIVATE_KEY,
  );
}

function app() {
  if (!adminReady()) return null;
  const { cert, getApps, initializeApp } = load<typeof import('firebase-admin/app')>('firebase-admin/app');
  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  }
  return getApps()[0] ?? null;
}

export function adminAuth() {
  const current = app();
  return current ? load<typeof import('firebase-admin/auth')>('firebase-admin/auth').getAuth(current) : null;
}

export function adminDb() {
  const current = app();
  return current ? load<typeof import('firebase-admin/firestore')>('firebase-admin/firestore').getFirestore(current) : null;
}
