type RouteResult = { distanceKm: number; durationMin: number; geometry: [number, number][] };

const POINT = /^-?\d{1,3}(\.\d+)?,-?\d{1,2}(\.\d+)?$/;

async function openRouteService(from: string, to: string, mode: string, key: string): Promise<RouteResult | null> {
  const profile = mode === 'walk' ? 'foot-walking' : 'driving-car';
  const response = await fetch(`https://api.openrouteservice.org/v2/directions/${profile}/geojson`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: key },
    body: JSON.stringify({ coordinates: [from, to].map((point) => point.split(',').map(Number)) }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    features?: { properties: { summary: { distance?: number; duration?: number } }; geometry: { coordinates: [number, number][] } }[];
  };
  const route = data.features?.[0];
  if (!route) return null;
  const { distance = 0, duration = 0 } = route.properties.summary;
  return { distanceKm: distance / 1000, durationMin: Math.round(duration / 60), geometry: route.geometry.coordinates };
}

/** Public demo server for local development; it only knows car routes. */
async function osrmDemo(from: string, to: string): Promise<RouteResult | null> {
  const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${from};${to}?overview=full&geometries=geojson`, {
    // The demo server answers 403 to requests that do not name their application.
    headers: { 'user-agent': 'Tripwise/1.0' },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
  };
  const route = data.routes?.[0];
  return route
    ? { distanceKm: route.distance / 1000, durationMin: Math.round(route.duration / 60), geometry: route.geometry.coordinates }
    : null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';
  const mode = searchParams.get('mode') ?? 'car';
  if (!POINT.test(from) || !POINT.test(to)) return Response.json({ error: 'missing_points' }, { status: 400 });

  const key = process.env.OPENROUTESERVICE_API_KEY;
  // Without a key, walking keeps the app's own estimate because the demo server would return car times.
  if (!key && mode === 'walk') return Response.json({ error: 'mode_unsupported' }, { status: 404 });
  const route = await (key ? openRouteService(from, to, mode, key) : osrmDemo(from, to)).catch(() => null);
  if (!route) return Response.json({ error: 'route_failed' }, { status: 502 });
  return Response.json({ ...route, distanceKm: Math.round(route.distanceKm * 10) / 10, disclaimer: 'estimate' });
}
