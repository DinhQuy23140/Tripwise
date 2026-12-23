import os from 'node:os';
import path from 'node:path';

/** Backups hold user data, so they live outside the repository. Override with BACKUP_DIR. */
export function backupRoot() {
  const root = path.resolve(process.env.BACKUP_DIR || path.join(os.homedir(), 'tripwise-backups'));
  const relative = path.relative(process.cwd(), root);
  if (!relative || (!relative.startsWith('..') && !path.isAbsolute(relative))) {
    throw new Error(`BACKUP_DIR must be outside the repository: ${root}`);
  }
  return root;
}

/** Firestore through the emulator when FIRESTORE_EMULATOR_HOST is set, otherwise with Admin credentials. */
export async function openFirestore() {
  const { cert, initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return getFirestore(initializeApp({ projectId: projectId || 'tripwise-local' }));
  }
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY.');
  }
  return getFirestore(initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) }));
}

/** Supabase Storage with the service key, or null when it is not configured. */
export async function openStorage() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(url, key, { auth: { persistSession: false } }).storage;
}
