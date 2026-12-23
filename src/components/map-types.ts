import type { Track } from '@/lib/track';

export type MapStop = { id: string; lat: number; lng: number; name: string; number: number };
export type Vehicle = { lat: number; lng: number; bearing?: number } | null;

/** First view of a trip without places: all of Vietnam with both archipelagos and their names, even on a phone. */
export const VIETNAM_VIEW = { lng: 110.3, lat: 13.5, zoom: 4.1 };

export type TripMapProps = {
  stops: MapStop[];
  route?: [number, number][];
  dark: boolean;
  /** Moves without re-rendering the map. */
  vehicle?: Track<Vehicle>;
  follow?: boolean;
  pitch?: number;
  terrain?: boolean;
  selectedId?: string;
  onStopPress?: (id: string) => void;
  onMapPress?: (lat: number, lng: number) => void;
};

/** West, south, east, north around the stops. */
export function stopBounds(stops: MapStop[]): [number, number, number, number] {
  const lngs = stops.map((stop) => stop.lng);
  const lats = stops.map((stop) => stop.lat);
  const pad = 0.004;
  return [Math.min(...lngs) - pad, Math.min(...lats) - pad, Math.max(...lngs) + pad, Math.max(...lats) + pad];
}

/** Changes when a stop is added, removed or moved, which is when the map should fit them again. */
export const stopsKey = (stops: MapStop[]) => stops.map((stop) => `${stop.id}:${stop.lat},${stop.lng}`).join('|');

export function mapStopsOf(stops: { id: string; lat: number | null; lng: number | null; name: string }[]): MapStop[] {
  return stops.flatMap((stop, index) => (stop.lat != null && stop.lng != null ? [{ id: stop.id, lat: stop.lat, lng: stop.lng, name: stop.name, number: index + 1 }] : []));
}
