import { createHmac, randomInt } from 'node:crypto';

import { adminDb } from '@/server/admin';
import { ipLimited, type OtpRecord } from '@/server/otp-store';
import { requireUser } from '@/server/require-user';

const subjects = {
  vi: 'Mã xác thực Tripwise',
  en: 'Tripwise verification code',
  ja: 'Tripwise確認コード',
};

const messages = {
  vi: (code: string) => `Mã xác thực Tripwise của bạn là ${code}.\nMã hết hạn sau 10 phút. Nếu bạn không yêu cầu mã này, hãy bỏ qua email.`,
  en: (code: string) => `Your Tripwise verification code is ${code}.\nIt expires in 10 minutes. If you did not ask for this code, ignore this email.`,
  ja: (code: string) => `Tripwiseの確認コードは ${code} です。\n有効期限は10分です。心当たりがない場合は、このメールを無視してください。`,
};

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!user.email) return Response.json({ error: 'missing_email' }, { status: 400 });

  const secret = process.env.OTP_HMAC_SECRET;
  const apiKey = process.env.BREVO_API_KEY;
  const sender = process.env.BREVO_SENDER;
  const db = adminDb();
  if (!secret || !apiKey || !sender || !db) {
    return Response.json({ error: 'otp_unconfigured' }, { status: 503 });
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (ipLimited(ip)) return Response.json({ error: 'rate_limited' }, { status: 429 });

  const ref = db.collection('emailOtps').doc(user.uid);
  const current = (await ref.get()).data() as OtpRecord | undefined;
  if (current && Date.now() - current.sentAt < 60_000) {
    return Response.json({ error: 'cooldown' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as { locale?: string };
  const locale = body.locale === 'en' || body.locale === 'ja' ? body.locale : 'vi';
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const hash = createHmac('sha256', secret).update(`${user.uid}:${code}`).digest('hex');
  await ref.set({ hash, expires: Date.now() + 10 * 60_000, tries: 0, sentAt: Date.now(), ip });

  const sent = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'api-key': apiKey },
    body: JSON.stringify({
      sender: { email: sender, name: 'Tripwise' },
      to: [{ email: user.email }],
      subject: subjects[locale],
      textContent: messages[locale](code),
    }),
  });
  if (!sent.ok) {
    await ref.delete();
    return Response.json({ error: 'email_failed' }, { status: 502 });
  }
  return Response.json({ ok: true });
}
