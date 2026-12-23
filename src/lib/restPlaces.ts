import { lineString, point } from '@turf/helpers';
import { nearestPointOnLine } from '@turf/nearest-point-on-line';

import { haversineKm, positionOnRoute } from './geo';
import type { DaySimulation, StopKind, TripDay } from './types';

export type RestPlace = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: string;
  phone: string | null;
  website: string | null;
  openingHours: string | null;
  stars: string | null;
  wifi: boolean;
  parking: boolean;
};

export type RestFilter = { type: string | null; wifi: boolean; parking: boolean; maxDetourKm: number };

type Point = { lat: number; lng: number };

/** Where a break is needed: the middle of the leg that passes the two-hour limit. */
export function restAnchor(day: TripDay, simulation: DaySimulation | undefined): { point: Point; beforeId: string } | null {
  const warning = simulation?.warnings.find((item) => item.type === 'NEED_REST');
  if (!warning?.stopId) return null;
  const leg = day.legs.find((item) => item.toStopId === warning.stopId);
  const middle = leg ? positionOnRoute(leg.geometry, 0.5) : null;
  return middle ? { point: { lat: middle.lat, lng: middle.lng }, beforeId: warning.stopId } : null;
}

export function lastLocated(day: TripDay): Point | null {
  const stop = day.stops.findLast((item) => item.lat != null && item.lng != null && item.kind !== 'lodging');
  return stop ? { lat: stop.lat as number, lng: stop.lng as number } : null;
}

/** Nearest to the route first; places that list opening hours or match an interest win close calls. */
export function rankPlaces(places: RestPlace[], anchor: Point, route: [number, number][], filter: RestFilter, interests: string[] = []) {
  const line = route.length > 1 ? lineString(route) : null;
  return places
    .map((place) => {
      const detourKm = line
        ? (nearestPointOnLine(line, point([place.lng, place.lat]), { units: 'kilometers' }).properties.dist ?? 0)
        : haversineKm(anchor, place);
      const liked = interests.some((interest) => `${place.type} ${place.name}`.toLowerCase().includes(interest.toLowerCase()));
      return { ...place, detourKm, score: detourKm - (place.openingHours ? 0.3 : 0) - (liked ? 0.5 : 0) - (place.name ? 0.3 : 0) };
    })
    .filter(
      (place) =>
        place.detourKm <= filter.maxDetourKm &&
        (!filter.type || place.type === filter.type) &&
        (!filter.wifi || place.wifi) &&
        (!filter.parking || place.parking),
    )
    .sort((a, b) => a.score - b.score);
}

export function searchKind(kind: StopKind): 'rest' | 'meal' | 'lodging' {
  return kind === 'lodging' || kind === 'meal' ? kind : 'rest';
}
