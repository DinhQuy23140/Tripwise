import { adminAuth } from '@/server/admin';
import { requireUser } from '@/server/require-user';

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const auth = adminAuth();
  if (!auth) return Response.json({ error: 'auth_unconfigured' }, { status: 503 });
  const account = await auth.getUser(user.uid);
  await auth.setCustomUserClaims(user.uid, { ...account.customClaims, role: 'authenticated' });
  return Response.json({ ok: true });
}
