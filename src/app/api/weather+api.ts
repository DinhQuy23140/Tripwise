export async function GET(request: Request) {
  const url = new URL(request.url);
  const lat = url.searchParams.get('lat');
  const lng = url.searchParams.get('lng');
  if (!lat || !lng) return Response.json({ error: 'missing_location' }, { status: 400 });
  const endpoint = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=precipitation_sum,weathercode&forecast_days=7&timezone=auto`;
  const response = await fetch(endpoint);
  if (!response.ok) return Response.json({ error: 'weather_failed' }, { status: 502 });
  return Response.json(await response.json());
}
