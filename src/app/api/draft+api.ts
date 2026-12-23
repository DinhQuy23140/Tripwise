import { z } from 'zod';

import type { Activity } from '@/lib/types';
import { adminDb } from '@/server/admin';
import { requireUser } from '@/server/require-user';

import { sampleActivities } from '../../../tests/fixtures/sample';

const DAILY_LIMIT = 10;
const input = z.object({
  destinationId: z.string().min(1).max(100),
  days: z.number().int().min(1).max(14),
  budget: z.number().min(0).max(1e12),
  partySize: z.number().int().min(1).max(100),
  month: z.number().int().min(1).max(12),
  interests: z.array(z.string().max(60)).max(20).default([]),
});
const output = z.object({ days: z.array(z.array(z.string())).max(14) });

/**
 * Asks a language model to arrange catalogue activities into days. It works with any OpenAI-compatible
 * service, so a free one can be chosen by environment variables. No personal data is sent.
 */
export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const url = process.env.AI_API_URL;
  const key = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;
  const db = adminDb();
  if (!url || !key || !model || !db) return Response.json({ error: 'ai_unconfigured' }, { status: 503 });

  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'invalid_input' }, { status: 400 });
  const wish = parsed.data;

  const usage = db.collection('aiUsage').doc(`${user.uid}_${new Date().toISOString().slice(0, 10)}`);
  const allowed = await db.runTransaction(async (transaction) => {
    const count = ((await transaction.get(usage)).data()?.count as number | undefined) ?? 0;
    if (count >= DAILY_LIMIT) return false;
    transaction.set(usage, { ownerId: user.uid, count: count + 1 });
    return true;
  });
  if (!allowed) return Response.json({ error: 'rate_limited' }, { status: 429 });

  const stored = await db.collection('activities').where('destinationId', '==', wish.destinationId).limit(80).get();
  const activities = stored.empty
    ? sampleActivities.filter((item) => item.destinationId === wish.destinationId)
    : stored.docs.map((item) => item.data() as Activity);
  if (!activities.length) return Response.json({ error: 'no_activities' }, { status: 404 });

  const catalogue = activities.map((item) => ({
    id: item.id,
    name: item.name.en ?? item.name.vi,
    kind: item.kind,
    minutes: item.durationMin,
    costVnd: item.cost,
    opens: item.openMinutes,
    closes: item.closeMinutes,
    months: item.months,
  }));
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You arrange travel days. Use only ids from the catalogue. Each day runs from 08:00 to 21:00, has at least one meal, and ends with one lodging except the last day. Do not repeat a visit. Times are minutes from midnight. Reply with JSON only: {"days":[["id","id"],["id"]]}.',
        },
        { role: 'user', content: JSON.stringify({ ...wish, catalogue }) },
      ],
    }),
    signal: AbortSignal.timeout(25_000),
  }).catch(() => null);
  if (!response?.ok) return Response.json({ error: 'ai_failed' }, { status: 502 });

  try {
    const reply = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const plan = output.parse(JSON.parse(reply.choices?.[0]?.message?.content ?? ''));
    return Response.json(plan);
  } catch {
    return Response.json({ error: 'ai_invalid_reply' }, { status: 502 });
  }
}
