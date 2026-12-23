import type { RestPlace } from '@/lib/restPlaces';
import { adminDb } from '@/server/admin';

const CACHE_MS = 24 * 60 * 60 * 1000;
const memory = new Map<string, { at: number; places: RestPlace[] }>();

const FILTERS = {
  lodging: ['[tourism~"^(hotel|guest_house|hostel|motel|camp_site)$"]'],
  meal: ['[amenity~"^(restaurant|fast_food|food_court)$"]'],
  rest: ['[highway~"^(rest_area|services)$"]', '[amenity~"^(fuel|cafe|restaurant)$"]'],
};

type OverpassElement = {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

function toPlace(element: OverpassElement): RestPlace | null {
  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;
  const tags = element.tags ?? {};
  if (lat == null || lng == null) return null;
  return {
    id: `${element.type}/${element.id}`,
    name: tags.name ?? '',
    lat,
    lng,
    type: tags.tourism ?? tags.amenity ?? tags.highway ?? '',
    phone: tags.phone ?? tags['contact:phone'] ?? null,
    website: tags.website ?? tags['contact:website'] ?? null,
    openingHours: tags.opening_hours ?? null,
    stars: tags.stars ?? null,
    wifi: tags.internet_access != null && tags.internet_access !== 'no',
    parking: tags.parking != null && tags.parking !== 'no',
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const lat = Number(url.searchParams.get('lat') ?? NaN);
  const lng = Number(url.searchParams.get('lng') ?? NaN);
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) {
    return Response.json({ error: 'invalid_location' }, { status: 400 });
  }
  const requested = url.searchParams.get('kind');
  const kind = requested === 'lodging' || requested === 'meal' ? requested : 'rest';
  const radius = [2500, 5000, 10000].find((value) => value === Number(url.searchParams.get('radius'))) ?? 2500;
  // Two decimals is a cell of about one kilometre, so nearby searches share one cached answer.
  const key = `${lat.toFixed(2)}_${lng.toFixed(2)}_${kind}_${radius}`;
  const fresh = (entry?: { at: number }) => entry && Date.now() - entry.at < CACHE_MS;

  const local = memory.get(key);
  if (local && fresh(local)) return Response.json({ places: local.places });
  const shared = adminDb()?.collection('placeCache').doc(key);
  const stored = (await shared?.get().catch(() => null))?.data() as { at: number; places: RestPlace[] } | undefined;
  if (stored && fresh(stored)) {
    memory.set(key, stored);
    return Response.json({ places: stored.places });
  }

  const around = `nwr(around:${radius},${lat.toFixed(2)},${lng.toFixed(2)})`;
  const query = `[out:json][timeout:20];(${FILTERS[kind].map((filter) => `${around}${filter};`).join('')});out center 60;`;
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'Tripwise/1.0' },
    body: `data=${encodeURIComponent(query)}`,
  }).catch(() => null);
  if (!response?.ok) {
    // An old answer helps more than an error when the public server is busy.
    const old = stored ?? local;
    return old ? Response.json({ places: old.places }) : Response.json({ error: 'search_failed' }, { status: 502 });
  }
  const data = (await response.json()) as { elements?: OverpassElement[] };
  const places = (data.elements ?? []).map(toPlace).filter((place): place is RestPlace => place !== null);
  const entry = { at: Date.now(), places };
  memory.set(key, entry);
  await shared?.set(entry).catch(() => undefined);
  return Response.json({ places });
}
