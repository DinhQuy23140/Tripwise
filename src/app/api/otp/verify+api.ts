import { createHmac, timingSafeEqual } from 'node:crypto';

import { adminAuth, adminDb } from '@/server/admin';
import type { OtpRecord } from '@/server/otp-store';
import { requireUser } from '@/server/require-user';

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const secret = process.env.OTP_HMAC_SECRET;
  const db = adminDb();
  const auth = adminAuth();
  if (!secret || !db || !auth) return Response.json({ error: 'otp_unconfigured' }, { status: 503 });

  const body = (await request.json().catch(() => ({}))) as { code?: unknown };
  if (typeof body.code !== 'string') return Response.json({ error: 'missing_code' }, { status: 400 });
  const hash = createHmac('sha256', secret).update(`${user.uid}:${body.code}`).digest('hex');
  const ref = db.collection('emailOtps').doc(user.uid);

  // A transaction keeps parallel guesses from bypassing the five-attempt limit.
  const error = await db.runTransaction(async (tx) => {
    const stored = (await tx.get(ref)).data() as OtpRecord | undefined;
    if (!stored) return 'missing_code';
    if (stored.expires < Date.now()) return 'expired';
    if (stored.tries >= 5) return 'too_many_tries';
    if (!timingSafeEqual(Buffer.from(hash), Buffer.from(stored.hash))) {
      tx.update(ref, { tries: stored.tries + 1 });
      return 'invalid_code';
    }
    tx.delete(ref);
    return null;
  });
  if (error) return Response.json({ error }, { status: error === 'too_many_tries' ? 429 : 400 });

  const account = await auth.getUser(user.uid);
  await auth.updateUser(user.uid, { emailVerified: true });
  await auth.setCustomUserClaims(user.uid, { ...account.customClaims, role: 'authenticated' });
  return Response.json({ ok: true, verified: true });
}
