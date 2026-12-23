import type {
  DaySimulation,
  Leg,
  Scenario,
  SimulationEvent,
  SimulationWarning,
  Stop,
  TimelineItem,
  TripDay,
} from './types';

const REST_THRESHOLD_MIN = 120;

function eventType(kind: Stop['kind']): SimulationEvent['type'] {
  if (kind === 'meal') return 'MEAL';
  if (kind === 'rest') return 'REST';
  if (kind === 'lodging') return 'SLEEP';
  return 'VISIT';
}

function legBetween(legs: Leg[], fromId: string, toId: string): Leg | undefined {
  return legs.find((leg) => leg.fromStopId === fromId && leg.toStopId === toId);
}

function groupAmount(item: { cost: number | null; costScope: Stop['costScope'] }, partySize: number): number {
  const cost = item.cost ?? 0;
  return item.costScope === 'person' ? cost * partySize : cost;
}

/** `costSoFar` is the running group cost, starting from `openingCost` (the total of earlier days). */
export function simulate(day: TripDay, legs: Leg[], scenario: Scenario, partySize = 1, openingCost = 0): DaySimulation {
  const stops = day.stops.filter((stop) => !stop.skipped);
  const timeline: TimelineItem[] = [];
  const events: SimulationEvent[] = [];
  const warnings: SimulationWarning[] = [];
  let clock = day.startMinutes + scenario.delayMinutes;
  let previousLeave = clock;
  let previousId: string | null = null;
  let continuousDrive = 0;
  let driveMinutes = 0;
  let visitMinutes = 0;
  let distanceKm = 0;
  let costSoFar = openingCost;

  for (const stop of stops) {
    let travel = 0;
    const incoming = legs.find((item) => item.toStopId === stop.id);
    // The first leg of a day can start at last night's lodging, which is not one of today's stops.
    if (!previousId && incoming && !day.stops.some((item) => item.id === incoming.fromStopId)) previousId = incoming.fromStopId;
    if (previousId) {
      // After a skipped stop there is no direct leg, so the planned leg into this stop stands in.
      const leg = legBetween(legs, previousId, stop.id) ?? incoming;
      const raw = leg?.durationMin ?? 0;
      travel = Math.round(raw * scenario.peakFactor) + scenario.bufferMinutes;
      const driveStart = previousLeave;
      clock = previousLeave + travel;
      driveMinutes += travel;
      distanceKm += leg?.distanceKm ?? 0;
      if (leg) costSoFar += groupAmount(leg, partySize);
      continuousDrive += travel;
      if (travel > 0) {
        events.push({
          type: 'DRIVE',
          from: driveStart,
          to: clock,
          legId: leg?.id,
        });
      }
      if (continuousDrive > REST_THRESHOLD_MIN) {
        warnings.push({
          stopId: stop.id,
          type: 'NEED_REST',
          params: { minutes: continuousDrive, threshold: REST_THRESHOLD_MIN },
        });
      }
    }

    const arrive = clock;
    let start = arrive;
    if (stop.actualArrive != null) {
      start = stop.actualArrive;
    } else if (stop.fixedStart != null) {
      if (arrive > stop.fixedStart) {
        warnings.push({
          stopId: stop.id,
          type: 'OVERLAP',
          params: { arrive, fixedStart: stop.fixedStart },
        });
      }
      start = Math.max(arrive, stop.fixedStart);
    }

    const previous = timeline[timeline.length - 1];
    if (previous && stop.actualArrive == null && start < previous.leave) {
      warnings.push({
        stopId: stop.id,
        type: 'OVERLAP',
        params: { start, previousLeave: previous.leave },
      });
    }

    if (
      stop.openMinutes != null &&
      stop.closeMinutes != null &&
      (start < stop.openMinutes || start > stop.closeMinutes)
    ) {
      warnings.push({
        stopId: stop.id,
        type: 'HOURS_HINT',
        params: { start, open: stop.openMinutes, close: stop.closeMinutes },
      });
    }

    const leave = start + stop.durationMin;
    costSoFar += groupAmount(stop, partySize);
    timeline.push({ stopId: stop.id, arrive: start, leave, costSoFar });
    events.push({ type: eventType(stop.kind), from: start, to: leave, stopId: stop.id });
    if (stop.kind === 'visit') visitMinutes += stop.durationMin;
    if (stop.kind === 'rest' || stop.kind === 'meal' || stop.kind === 'lodging') {
      continuousDrive = 0;
    }
    previousLeave = leave;
    previousId = stop.id;
    clock = leave;
  }

  if (clock > day.endLimitMinutes) {
    warnings.push({
      type: 'TOO_DENSE',
      params: { endsAt: clock, limit: day.endLimitMinutes },
    });
  }

  return {
    timeline,
    events,
    warnings,
    driveMinutes,
    visitMinutes,
    distanceKm,
    endsAt: clock,
  };
}

export function simulateTrip(
  days: TripDay[],
  scenario: Scenario,
  budget: number,
  partySize: number,
): { days: DaySimulation[]; warnings: SimulationWarning[]; totalCost: number } {
  let totalCost = 0;
  const results = days.map((day) => {
    const result = simulate(day, day.legs, scenario, partySize, totalCost);
    // Same rules as summarizeCosts: skipped stops are free, every leg with a cost counts.
    totalCost += day.stops.reduce((sum, stop) => sum + (stop.skipped ? 0 : groupAmount(stop, partySize)), 0);
    totalCost += day.legs.reduce((sum, leg) => sum + groupAmount(leg, partySize), 0);
    return result;
  });
  const warnings = results.flatMap((result) => result.warnings);
  days.forEach((day, index) => {
    if (index < days.length - 1 && !day.stops.some((stop) => stop.kind === 'lodging' && !stop.skipped)) {
      warnings.push({ type: 'NO_LODGING', params: { dayId: day.id, date: day.date } });
    }
  });
  if (totalCost > budget) {
    warnings.push({ type: 'OVER_BUDGET', params: { totalCost, budget } });
  }
  return { days: results, warnings, totalCost };
}
