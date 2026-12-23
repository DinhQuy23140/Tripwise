import { adminAuth } from './admin';

export type ServerUser = { uid: string; email: string | null; emailVerified: boolean };

/** Identity always comes from the verified Firebase ID token, never from the request body. */
export async function requireUser(request: Request): Promise<ServerUser | Response> {
  const auth = adminAuth();
  if (!auth) return Response.json({ error: 'auth_unconfigured' }, { status: 503 });
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return Response.json({ error: 'unauthenticated' }, { status: 401 });
  try {
    const decoded = await auth.verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email ?? null, emailVerified: decoded.email_verified === true };
  } catch {
    return Response.json({ error: 'unauthenticated' }, { status: 401 });
  }
}
