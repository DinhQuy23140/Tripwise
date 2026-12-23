import { localizedName } from './format';
import { relinkTrip } from './itinerary';
import { simulateTrip } from './simulate';
import type { Activity, Destination, LocaleCode, Stop, StopKind, Trip, TripDay } from './types';

export type DraftOptions = {
  ownerId: string;
  authorName: string;
  destination: Destination;
  activities: Activity[];
  days: number;
  budget: number;
  partySize: number;
  startDate: string;
  locale?: LocaleCode;
  /** Names for places the plan needs before the user picks one. */
  labels?: { rest: string; lodging: string };
};

export type DraftResult = { trip: Trip; feasible: boolean; warnings: string[] };

const SCENARIO = { delayMinutes: 0, rain: false, peakFactor: 1, bufferMinutes: 10 };
/** Warnings about how the days are arranged. Travel costs are always typed by the user later. */
const isConstraint = (type: string) => type !== 'MISSING_LEG_COST';

/** Constraint errors found by the simulator; used to compare plans before and after repair. */
export function draftWarnings(trip: Trip): string[] {
  return simulateTrip(trip.days, SCENARIO, trip.budget, trip.partySize)
    .warnings.map((warning) => warning.type)
    .filter(isConstraint);
}

const result = (trip: Trip): DraftResult => {
  const warnings = draftWarnings(trip);
  return { trip, feasible: warnings.length === 0, warnings };
};

function stopFromActivity(activity: Activity, options: DraftOptions, key: string): Stop {
  return {
    id: `draft-${activity.id}-${key}`,
    kind: activity.kind,
    name: localizedName(activity.name, options.locale ?? 'vi'),
    lat: activity.lat ?? options.destination.lat,
    lng: activity.lng ?? options.destination.lng,
    durationMin: activity.durationMin,
    cost: activity.cost,
    costScope: activity.kind === 'lodging' ? 'group' : 'person',
    fixedStart: activity.kind === 'lodging' ? 20 * 60 : null,
    openMinutes: activity.openMinutes,
    closeMinutes: activity.closeMinutes,
    indoor: activity.indoor,
    placeId: activity.id,
    arrived: false,
    skipped: false,
  };
}

function placeholder(kind: StopKind, name: string, options: DraftOptions, key: string): Stop {
  return {
    id: `draft-${kind}-${key}`,
    kind,
    name,
    lat: options.destination.lat,
    lng: options.destination.lng,
    durationMin: kind === 'lodging' ? 60 : 20,
    cost: 0,
    costScope: 'group',
    fixedStart: kind === 'lodging' ? 20 * 60 : null,
    openMinutes: null,
    closeMinutes: null,
    indoor: true,
    placeId: null,
    arrived: false,
    skipped: false,
  };
}

const forDestination = (options: DraftOptions) => options.activities.filter((item) => item.destinationId === options.destination.id);
const dayCount = (options: DraftOptions) => Math.max(1, options.days);

function buildTrip(options: DraftOptions, stopsByDay: Stop[][]): Trip {
  const start = Date.parse(`${options.startDate}T00:00:00Z`);
  const days: TripDay[] = stopsByDay.map((stops, index) => ({
    id: `draft-day-${index + 1}`,
    date: new Date(start + index * 86_400_000).toISOString().slice(0, 10),
    startMinutes: 8 * 60,
    endLimitMinutes: 21 * 60,
    stops,
    legs: [],
  }));
  const name = localizedName(options.destination.name, options.locale ?? 'vi');
  return relinkTrip({
    id: `draft-${Date.now()}`,
    ownerId: options.ownerId,
    memberIds: [options.ownerId],
    roles: { [options.ownerId]: 'owner' },
    title: name,
    destinationId: options.destination.id,
    destinationName: name,
    startDate: options.startDate,
    transport: 'car',
    budget: options.budget,
    partySize: options.partySize,
    timezone: 'Asia/Ho_Chi_Minh',
    visibility: 'private',
    authorName: options.authorName,
    sourceAuthorName: null,
    days,
    packing: [],
    bufferMinutes: SCENARIO.bufferMinutes,
    updatedAt: Date.now(),
  });
}

/** Rule-based plan: each day has a visit, a meal, a rest and, except the last day, a place to sleep. */
export function draftTrip(options: DraftOptions): DraftResult {
  const activities = forDestination(options);
  const of = (kind: StopKind) => activities.filter((item) => item.kind === kind);
  const [visits, meals] = [of('visit'), of('meal')];
  const lodging = of('lodging')[0];
  const labels = options.labels ?? { rest: 'Nghỉ chân', lodging: 'Nơi ngủ' };
  const days = Array.from({ length: dayCount(options) }, (_, index) => {
    const stops: Stop[] = [];
    const visit = visits[index % Math.max(visits.length, 1)];
    const meal = meals[index % Math.max(meals.length, 1)];
    if (visit) stops.push(stopFromActivity(visit, options, `${index}-a`));
    if (meal) stops.push(stopFromActivity(meal, options, `${index}-b`));
    stops.push(placeholder('rest', labels.rest, options, String(index)));
    if (index < dayCount(options) - 1) {
      stops.push(lodging ? stopFromActivity(lodging, options, `${index}-c`) : placeholder('lodging', labels.lodging, options, String(index)));
    }
    return stops;
  });
  return result(buildTrip(options, days));
}

/** Turns activity ids chosen by a language model into a trip. Unknown ids and repeated visits are dropped. */
export function tripFromPlan(options: DraftOptions, plan: string[][]): DraftResult {
  const known = new Map(forDestination(options).map((item) => [item.id, item]));
  const visited = new Set<string>();
  const days = Array.from({ length: dayCount(options) }, (_, index) =>
    (plan[index] ?? []).flatMap((id, position) => {
      const activity = known.get(id);
      if (!activity || (activity.kind === 'visit' && visited.has(id))) return [];
      visited.add(id);
      return [stopFromActivity(activity, options, `${index}-${position}`)];
    }),
  );
  return result(buildTrip(options, days));
}

/** Repairs a plan until the simulator accepts it or nothing is left that may be removed. */
export function repairDraft(options: DraftOptions, draft: DraftResult): DraftResult & { changes: number } {
  const labels = options.labels ?? { rest: 'Nghỉ chân', lodging: 'Nơi ngủ' };
  const lodging = forDestination(options).find((item) => item.kind === 'lodging');
  let changes = 0;
  const last = draft.trip.days.length - 1;
  let trip = relinkTrip({
    ...draft.trip,
    days: draft.trip.days.map((day, index) => {
      const others = day.stops.filter((stop) => stop.kind !== 'lodging');
      const sleep = day.stops.find((stop) => stop.kind === 'lodging');
      // One place to sleep, at the end of each night of the trip.
      const added = lodging ? stopFromActivity(lodging, options, `${index}-fix`) : placeholder('lodging', labels.lodging, options, String(index));
      const stops = index === last ? others : [...others, sleep ?? added];
      if (stops.length !== day.stops.length || stops.some((stop, at) => stop.id !== day.stops[at].id)) changes += 1;
      return { ...day, stops };
    }),
  });
  let warnings = draftWarnings(trip);
  while (warnings.length) {
    // The visit whose removal leaves the fewest warnings goes first.
    const visits = trip.days.flatMap((day) => day.stops.filter((stop) => stop.kind === 'visit').map((stop) => stop.id));
    let best: { trip: Trip; warnings: string[] } | null = null;
    for (const id of visits) {
      const next = relinkTrip({ ...trip, days: trip.days.map((day) => ({ ...day, stops: day.stops.filter((stop) => stop.id !== id) })) });
      const left = draftWarnings(next);
      if (left.length < (best?.warnings ?? warnings).length) best = { trip: next, warnings: left };
    }
    if (!best) break;
    ({ trip, warnings } = best);
    changes += 1;
  }
  return { trip, warnings, feasible: warnings.length === 0, changes };
}
