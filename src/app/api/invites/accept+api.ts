import { adminDb } from '@/server/admin';
import { requireUser } from '@/server/require-user';

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const db = adminDb();
  if (!db) return Response.json({ error: 'auth_unconfigured' }, { status: 503 });
  // An unverified address would let anyone claim someone else's invitation.
  if (!user.email || !user.emailVerified) return Response.json({ ok: true, joined: 0 });

  const invites = await db.collection('invites').where('email', '==', user.email.toLowerCase()).get();
  let joined = 0;
  for (const invite of invites.docs) {
    const { tripId, role, ownerId } = invite.data() as { tripId: string; role: 'editor' | 'viewer'; ownerId: string };
    const tripRef = db.collection('trips').doc(tripId);
    await db.runTransaction(async (tx) => {
      const trip = (await tx.get(tripRef)).data();
      if (trip && trip.ownerId === ownerId && trip.ownerId !== user.uid) {
        tx.update(tripRef, {
          memberIds: [...new Set([...(trip.memberIds as string[]), user.uid])],
          roles: { ...trip.roles, [user.uid]: role },
          updatedAt: Date.now(),
        });
        joined += 1;
      }
      tx.delete(invite.ref);
    });
  }
  return Response.json({ ok: true, joined });
}
