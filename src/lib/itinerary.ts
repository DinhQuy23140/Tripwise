import { estimateLeg } from './geo';
import type { Leg, Stop, TransportMode, Trip, TripDay } from './types';

/** `origin` is last night's lodging, which is where the day starts. */
export function rebuildLegs(day: TripDay, transport: TransportMode, origin?: Stop): Leg[] {
  const legs: Leg[] = [];
  const chain = origin ? [origin, ...day.stops] : day.stops;
  for (let index = 1; index < chain.length; index += 1) {
    const from = chain[index - 1];
    const to = chain[index];
    const existing = day.legs.find((leg) => leg.fromStopId === from.id && leg.toStopId === to.id);
    if (from.lat == null || from.lng == null || to.lat == null || to.lng == null) {
      legs.push(
        existing ?? {
          id: `leg-${from.id}-${to.id}`,
          fromStopId: from.id,
          toStopId: to.id,
          durationMin: 20,
          distanceKm: 0,
          cost: null,
          costScope: 'group',
          geometry: [],
        },
      );
      continue;
    }
    const estimate = estimateLeg({ lat: from.lat, lng: from.lng }, { lat: to.lat, lng: to.lng }, transport);
    legs.push({
      id: existing?.id ?? `leg-${from.id}-${to.id}`,
      fromStopId: from.id,
      toStopId: to.id,
      durationMin: existing?.durationMin ?? estimate.durationMin,
      distanceKm: existing?.distanceKm ?? estimate.distanceKm,
      cost: existing?.cost ?? null,
      costScope: existing?.costScope ?? 'group',
      geometry: existing?.geometry?.length ? existing.geometry : estimate.geometry,
      routed: existing?.routed ?? false,
    });
  }
  return legs;
}

/** Rebuilds every leg after an edit, keeping routes and costs of legs that still exist. */
export function relinkTrip(trip: Trip): Trip {
  let origin: Stop | undefined;
  const days = trip.days.map((day) => {
    const legs = rebuildLegs(day, trip.transport, day.stops.length ? origin : undefined);
    origin = day.stops.findLast((stop) => stop.kind === 'lodging' && !stop.skipped);
    return { ...day, legs };
  });
  return { ...trip, days };
}

/** Travel times depend on the vehicle, so legs are estimated again; costs the user typed stay. */
export function changeTransport(trip: Trip, transport: TransportMode): Trip {
  const fresh = relinkTrip({ ...trip, transport, days: trip.days.map((day) => ({ ...day, legs: [] })) });
  return {
    ...fresh,
    days: fresh.days.map((day, index) => ({
      ...day,
      legs: day.legs.map((leg) => {
        const old = trip.days[index].legs.find((item) => item.fromStopId === leg.fromStopId && item.toStopId === leg.toStopId);
        return old ? { ...leg, cost: old.cost, costScope: old.costScope } : leg;
      }),
    })),
  };
}

export function patchStop(trip: Trip, stopId: string, patch: Partial<Stop>): Trip {
  return { ...trip, days: trip.days.map((day) => ({ ...day, stops: day.stops.map((stop) => (stop.id === stopId ? { ...stop, ...patch } : stop)) })) };
}

export function removeStop(trip: Trip, stopId: string): Trip {
  return { ...trip, days: trip.days.map((day) => ({ ...day, stops: day.stops.filter((stop) => stop.id !== stopId) })) };
}

/** Lodging closes the day, so other stops go before it unless `beforeId` names a place. */
export function insertStop(trip: Trip, dayId: string, stop: Stop, beforeId?: string): Trip {
  return {
    ...trip,
    days: trip.days.map((day) => {
      if (day.id !== dayId) return day;
      const stops = [...day.stops];
      const before = stops.findIndex((item) => item.id === beforeId);
      const lodging = stops.findIndex((item) => item.kind === 'lodging');
      const at = before >= 0 ? before : stop.kind !== 'lodging' && lodging >= 0 ? lodging : stops.length;
      stops.splice(at, 0, stop);
      return { ...day, stops };
    }),
  };
}

export function reorderStops(day: TripDay, fromIndex: number, toIndex: number, transport: TransportMode): TripDay {
  const stops = [...day.stops];
  const [moved] = stops.splice(fromIndex, 1);
  if (!moved) return day;
  stops.splice(toIndex, 0, moved);
  const next = { ...day, stops };
  return { ...next, legs: rebuildLegs(next, transport) };
}

export function moveStopToDay(trip: Trip, stopId: string, targetDayId: string): Trip {
  let moving: Stop | null = null;
  const stripped = trip.days.map((day) => {
    const found = day.stops.find((stop) => stop.id === stopId);
    if (!found) return day;
    moving = found;
    const stops = day.stops.filter((stop) => stop.id !== stopId);
    const next = { ...day, stops };
    return { ...next, legs: rebuildLegs(next, trip.transport) };
  });
  if (!moving) return trip;
  const days = stripped.map((day) => {
    if (day.id !== targetDayId) return day;
    const stops = [...day.stops, moving as Stop];
    const next = { ...day, stops };
    return { ...next, legs: rebuildLegs(next, trip.transport) };
  });
  return { ...trip, days, updatedAt: Date.now() };
}

export function insertRestBefore(day: TripDay, stopId: string, rest: Stop, transport: TransportMode): TripDay {
  const index = day.stops.findIndex((stop) => stop.id === stopId);
  const stops = [...day.stops];
  stops.splice(Math.max(index, 0), 0, rest);
  const next = { ...day, stops };
  return { ...next, legs: rebuildLegs(next, transport) };
}

export function optimizeOrder(day: TripDay, transport: TransportMode): TripDay {
  if (day.stops.length < 3) return day;
  const fixed = day.stops.filter((stop) => stop.fixedStart != null || stop.kind === 'lodging');
  const flexible = day.stops.filter((stop) => stop.fixedStart == null && stop.kind !== 'lodging');
  const ordered: Stop[] = [];
  const remaining = [...flexible];
  let current = remaining.shift();
  if (current) ordered.push(current);
  while (remaining.length && current) {
    remaining.sort((a, b) => {
      const da = current?.lat != null && a.lat != null ? Math.hypot(current.lat - a.lat, (current.lng ?? 0) - (a.lng ?? 0)) : 0;
      const db = current?.lat != null && b.lat != null ? Math.hypot(current.lat - b.lat, (current.lng ?? 0) - (b.lng ?? 0)) : 0;
      return da - db;
    });
    current = remaining.shift();
    if (current) ordered.push(current);
  }
  const stops = [...ordered, ...fixed.filter((stop) => !ordered.some((item) => item.id === stop.id))];
  const next = { ...day, stops };
  return { ...next, legs: rebuildLegs(next, transport) };
}

export function feasibilityScore(warningCount: number, stopCount: number): number {
  if (stopCount === 0) return 0;
  return Math.max(0, Math.round(100 - warningCount * 15));
}
