import type { SupabaseClient } from '@supabase/supabase-js';

import { getFirebaseAuth } from './firebase';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const BUCKET = 'trip-files';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const storageEnabled = Boolean(url && key);

let client: SupabaseClient | null = null;

async function getSupabase(): Promise<SupabaseClient> {
  if (!url || !key) throw new Error('storage_unconfigured');
  const { createClient } = await import('@supabase/supabase-js');
  client ??= createClient(url, key, {
    accessToken: async () => (await getFirebaseAuth()?.currentUser?.getIdToken()) ?? null,
  });
  return client;
}

/** Stores a private file in the signed-in user's own folder and returns its path. */
export async function uploadTripFile(name: string, uri: string, type: string): Promise<string> {
  const uid = getFirebaseAuth()?.currentUser?.uid;
  if (!uid) throw new Error('unauthenticated');
  if (!FILE_TYPES.includes(type)) throw new Error('file_type');
  const content = await (await fetch(uri)).arrayBuffer();
  if (content.byteLength > MAX_FILE_BYTES) throw new Error('file_too_large');
  const extension = name.split('.').pop()?.replace(/[^a-z0-9]/gi, '') || 'bin';
  // One flat folder per user keeps account deletion complete.
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
  const { error } = await (await getSupabase()).storage.from(BUCKET).upload(path, content, { contentType: type });
  if (error) throw error;
  return path;
}

export async function tripFileUrl(path: string): Promise<string> {
  const { data, error } = await (await getSupabase()).storage.from(BUCKET).createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteTripFile(path: string) {
  const { error } = await (await getSupabase()).storage.from(BUCKET).remove([path]);
  if (error) throw error;
}
