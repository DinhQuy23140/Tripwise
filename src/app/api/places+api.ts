export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get('q')?.trim().slice(0, 120);
  if (!query) return Response.json({ features: [] });
  const photon = new URL('https://photon.komoot.io/api/');
  photon.searchParams.set('q', query);
  photon.searchParams.set('limit', '8');
  // Photon has no Vietnamese or Japanese index. Without `lang` it returns local names, which suits both.
  if (url.searchParams.get('lang') === 'en') photon.searchParams.set('lang', 'en');
  const lat = Number(url.searchParams.get('lat') ?? NaN);
  const lng = Number(url.searchParams.get('lng') ?? NaN);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    photon.searchParams.set('lat', String(lat));
    photon.searchParams.set('lon', String(lng));
  }
  const response = await fetch(photon).catch(() => null);
  if (!response?.ok) return Response.json({ error: 'place_search_failed' }, { status: 502 });
  return Response.json(await response.json());
}
