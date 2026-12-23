export type StreetPhoto = { id: string; url: string; takenAt: number | null };

/** About 300 metres each way; Mapillary limits how large the searched area may be. */
const HALF_BOX = 0.003;

export async function GET(request: Request) {
  const token = process.env.MAPILLARY_TOKEN;
  if (!token) return Response.json({ error: 'photos_unconfigured' }, { status: 503 });
  const params = new URL(request.url).searchParams;
  const lat = Number(params.get('lat') ?? NaN);
  const lng = Number(params.get('lng') ?? NaN);
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return Response.json({ error: 'invalid_location' }, { status: 400 });

  const target = new URL('https://graph.mapillary.com/images');
  target.searchParams.set('fields', 'id,thumb_1024_url,captured_at');
  target.searchParams.set('bbox', [lng - HALF_BOX, lat - HALF_BOX, lng + HALF_BOX, lat + HALF_BOX].map((value) => value.toFixed(5)).join(','));
  target.searchParams.set('limit', '4');
  const response = await fetch(target, { headers: { authorization: `OAuth ${token}` }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!response?.ok) return Response.json({ error: 'photos_failed' }, { status: 502 });
  const body = (await response.json()) as { data?: { id: string; thumb_1024_url?: string; captured_at?: number }[] };
  const photos: StreetPhoto[] = (body.data ?? []).flatMap((item) =>
    item.thumb_1024_url ? [{ id: item.id, url: item.thumb_1024_url, takenAt: item.captured_at ?? null }] : [],
  );
  return Response.json({ photos }, { headers: { 'cache-control': 'public, max-age=3600' } });
}
