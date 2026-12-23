import { summarizeCosts } from '../../src/lib/costs';
import { buildGpx, buildIcs, buildKml } from '../../src/lib/exportFiles';
import { toPublicTrip } from '../../src/lib/privacy';
import { simulate, simulateTrip } from '../../src/lib/simulate';
import { sampleDay, sampleTrip } from '../fixtures/sample';

const scenario = { delayMinutes: 0, rain: false, peakFactor: 1, bufferMinutes: 0 };

test('simulate calculates arrival from previous departure plus travel', () => {
  const day = sampleDay();
  const result = simulate(day, day.legs, scenario);
  expect(result.timeline[0]?.arrive).toBe(8 * 60);
  expect(result.timeline[0]?.leave).toBe(8 * 60 + 90);
  expect(result.timeline[1]?.arrive).toBe(14 * 60);
});

test('late arrival to a fixed stop reports OVERLAP', () => {
  const day = sampleDay();
  day.stops[1].fixedStart = 9 * 60;
  const result = simulate(day, day.legs, scenario);
  expect(result.warnings.some((warning) => warning.type === 'OVERLAP')).toBe(true);
});

test('missing lodging before the last day reports NO_LODGING', () => {
  const trip = sampleTrip();
  trip.days[0].stops = trip.days[0].stops.filter((stop) => stop.kind !== 'lodging');
  const result = simulateTrip(trip.days, scenario, trip.budget, trip.partySize);
  expect(result.warnings.some((warning) => warning.type === 'NO_LODGING')).toBe(true);
});

test('cost summary multiplies per-person costs and flags missing leg costs', () => {
  const trip = sampleTrip();
  trip.days[0].legs[0].cost = null;
  const summary = summarizeCosts(trip);
  expect(summary.byKind.visit).toBe(200000 * 2 * 2);
  expect(summary.missingLegCosts).toBe(1);
});

test('exports and public snapshot omit private fields', () => {
  const trip = sampleTrip();
  trip.days[0].stops[0].bookingCode = 'SECRET';
  trip.days[0].stops[0].privateNote = 'note';
  expect(buildIcs(trip, 'vi')).toMatch(/BEGIN:VCALENDAR/);
  expect(buildGpx(trip)).toMatch(/<gpx/);
  expect(buildKml(trip)).toMatch(/<kml/);
  const shared = toPublicTrip(trip);
  expect(shared.days[0].stops[0].bookingCode).toBeUndefined();
  expect(shared.startDate).toBe('');
  expect(shared.tickets).toEqual([]);
});
