import { along } from '@turf/along';
import { bearing } from '@turf/bearing';
import { lineString, point } from '@turf/helpers';
import { length } from '@turf/length';

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function estimateLeg(a: { lat: number; lng: number }, b: { lat: number; lng: number }, mode: string) {
  const distanceKm = haversineKm(a, b);
  const speed = mode === 'walk' ? 4.5 : mode === 'motorbike' ? 35 : mode === 'bus' ? 28 : 40;
  return {
    distanceKm: Math.round(distanceKm * 10) / 10,
    durationMin: Math.max(5, Math.round((distanceKm / speed) * 60)),
    geometry: [
      [a.lng, a.lat],
      [b.lng, b.lat],
    ] as [number, number][],
  };
}

export function positionOnRoute(route: [number, number][], progress: number) {
  if (route.length === 0) return null;
  if (route.length === 1) {
    return { lng: route[0][0], lat: route[0][1], bearing: 0 };
  }
  const line = lineString(route);
  const total = length(line, { units: 'kilometers' });
  const clamped = Math.max(0, Math.min(1, progress));
  const distance = total * clamped;
  const current = along(line, distance, { units: 'kilometers' });
  const ahead = along(line, Math.min(total, distance + Math.max(total * 0.01, 0.02)), { units: 'kilometers' });
  const heading = bearing(point(current.geometry.coordinates), point(ahead.geometry.coordinates));
  return {
    lng: current.geometry.coordinates[0],
    lat: current.geometry.coordinates[1],
    bearing: heading,
  };
}

export function encodePolyline(points: [number, number][]): string {
  let lastLat = 0;
  let lastLng = 0;
  let result = '';
  const encode = (value: number) => {
    let next = value < 0 ? ~(value << 1) : value << 1;
    let chunk = '';
    while (next >= 0x20) {
      chunk += String.fromCharCode((0x20 | (next & 0x1f)) + 63);
      next >>= 5;
    }
    chunk += String.fromCharCode(next + 63);
    return chunk;
  };
  for (const [lng, lat] of points) {
    const latE5 = Math.round(lat * 1e5);
    const lngE5 = Math.round(lng * 1e5);
    result += encode(latE5 - lastLat);
    result += encode(lngE5 - lastLng);
    lastLat = latE5;
    lastLng = lngE5;
  }
  return result;
}
