import { adminDb } from '@/server/admin';
import { requireUser } from '@/server/require-user';

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const db = adminDb();
  if (!db) return Response.json({ error: 'auth_unconfigured' }, { status: 503 });

  const body = (await request.json().catch(() => ({}))) as { tripId?: unknown; email?: unknown; role?: unknown };
  if (typeof body.tripId !== 'string' || !body.tripId || body.tripId.includes('/') || typeof body.email !== 'string' || !body.email) {
    return Response.json({ error: 'missing_fields' }, { status: 400 });
  }
  const trip = await db.collection('trips').doc(body.tripId).get();
  if (!trip.exists || trip.data()?.ownerId !== user.uid) {
    return Response.json({ error: 'forbidden' }, { status: 403 });
  }
  const email = body.email.trim().toLowerCase();
  // One document per trip and address, so inviting again updates the role.
  await db.collection('invites').doc(`${body.tripId}_${encodeURIComponent(email)}`).set({
    tripId: body.tripId,
    email,
    role: body.role === 'editor' ? 'editor' : 'viewer',
    ownerId: user.uid,
    createdAt: Date.now(),
  });
  return Response.json({ ok: true });
}
