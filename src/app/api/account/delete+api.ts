import { createClient } from '@supabase/supabase-js';

import { adminAuth, adminDb } from '@/server/admin';
import { requireUser } from '@/server/require-user';

async function deleteFiles(uid: string) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  const bucket = createClient(url, key, { auth: { persistSession: false } }).storage.from('trip-files');
  for (;;) {
    // Deleting shifts the list, so the first page is read until it is empty.
    const { data, error } = await bucket.list(uid, { limit: 100 });
    if (error) throw error;
    if (!data.length) return;
    const removed = await bucket.remove(data.map((file) => `${uid}/${file.name}`));
    if (removed.error) throw removed.error;
    if (!removed.data.length) throw new Error('files_not_deleted');
  }
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const db = adminDb();
  const auth = adminAuth();
  if (!db || !auth) return Response.json({ error: 'auth_unconfigured' }, { status: 503 });

  await deleteFiles(user.uid);
  for (const name of ['trips', 'shares', 'publicTrips', 'invites', 'reviews', 'aiUsage']) {
    const owned = await db.collection(name).where('ownerId', '==', user.uid).get();
    for (const item of owned.docs) await db.recursiveDelete(item.ref);
  }
  const joined = await db.collection('trips').where('memberIds', 'array-contains', user.uid).get();
  for (const item of joined.docs) {
    const trip = item.data();
    const roles = { ...trip.roles };
    delete roles[user.uid];
    await item.ref.update({ roles, memberIds: (trip.memberIds as string[]).filter((id) => id !== user.uid) });
  }
  for (const path of ['users', 'consents', 'emailOtps']) await db.recursiveDelete(db.collection(path).doc(user.uid));
  // Last, so a failed run can be repeated with the same account.
  await auth.deleteUser(user.uid);
  return Response.json({ ok: true });
}
