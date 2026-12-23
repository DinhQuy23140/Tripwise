import { summarizeCosts } from './costs';
import { feasibilityScore } from './itinerary';
import { simulateTrip } from './simulate';
import { localIsoDate } from './tripDates';
import type { CostBreakdown, Scenario, Trip } from './types';

export type TripStatus = 'undated' | 'upcoming' | 'ongoing' | 'past';

export type TripMetrics = {
  result: ReturnType<typeof simulateTrip>;
  costs: CostBreakdown;
  /** False while no price has been entered at all; the total is then unknown, not zero. */
  priced: boolean;
  distanceKm: number;
  driveMinutes: number;
  visitMinutes: number;
  nights: number;
  stops: number;
  warnings: number;
  score: number;
};

export const planScenario = (trip: Trip): Scenario => ({ delayMinutes: 0, rain: false, peakFactor: trip.peakFactor ?? 1, bufferMinutes: trip.bufferMinutes ?? 0 });

export function measureTrip(trip: Trip, scenario: Scenario = planScenario(trip)): TripMetrics {
  const result = simulateTrip(trip.days, scenario, trip.budget, trip.partySize);
  const planned = trip.days.flatMap((day) => day.stops).filter((stop) => !stop.skipped);
  const sum = (key: 'distanceKm' | 'driveMinutes' | 'visitMinutes') => result.days.reduce((total, day) => total + day[key], 0);
  return {
    result,
    costs: summarizeCosts(trip),
    priced: planned.some((stop) => !stop.costUnset) || trip.days.some((day) => day.legs.some((leg) => leg.cost != null)),
    distanceKm: sum('distanceKm'),
    driveMinutes: sum('driveMinutes'),
    visitMinutes: sum('visitMinutes'),
    nights: trip.days.filter((day) => day.stops.some((stop) => stop.kind === 'lodging' && !stop.skipped)).length,
    stops: planned.length,
    warnings: result.warnings.length,
    score: feasibilityScore(result.warnings.length, planned.length),
  };
}

const cache = new WeakMap<Trip, TripMetrics>();

/** Every list, card and overview reads these figures, so they always agree. Saved trips never change in place. */
export function tripMetrics(trip: Trip): TripMetrics {
  let metrics = cache.get(trip);
  if (!metrics) cache.set(trip, (metrics = measureTrip(trip)));
  return metrics;
}

export function tripStatus(trip: Trip, today = localIsoDate()): TripStatus {
  const first = trip.days[0]?.date;
  const last = trip.days.at(-1)?.date;
  if (!first || !last) return 'undated';
  return today < first ? 'upcoming' : today > last ? 'past' : 'ongoing';
}

const ORDER: Record<TripStatus, number> = { ongoing: 0, upcoming: 1, undated: 2, past: 3 };

/** The current trip first, then the nearest departure, then the most recent past trip. */
export function sortTrips(trips: Trip[], today = localIsoDate()): Trip[] {
  return trips
    .map((trip) => ({ trip, status: tripStatus(trip, today) }))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || (a.status === 'past' ? -1 : 1) * a.trip.startDate.localeCompare(b.trip.startDate))
    .map((item) => item.trip);
}
