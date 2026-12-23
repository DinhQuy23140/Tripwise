import { summarizeCosts } from '@/lib/costs';
import { toPublicTrip } from '@/lib/privacy';
import { simulateTrip } from '@/lib/simulate';
import type { Stop, Trip } from '@/lib/types';

import { sampleTrip } from '../fixtures/sample';

const scenario = { delayMinutes: 0, rain: false, peakFactor: 1, bufferMinutes: 0 };

function stop(id: string, patch: Partial<Stop>): Stop {
  return {
    id,
    kind: 'visit',
    name: id,
    lat: null,
    lng: null,
    durationMin: 30,
    cost: 0,
    costScope: 'group',
    fixedStart: null,
    openMinutes: null,
    closeMinutes: null,
    indoor: false,
    placeId: null,
    arrived: false,
    skipped: false,
    ...patch,
  };
}

function twoDayTrip(): Trip {
  const day = { startMinutes: 480, endLimitMinutes: 1260 };
  return {
    ...sampleTrip(),
    partySize: 3,
    budget: 1000,
    days: [
      {
        ...day,
        id: 'd1',
        date: '2026-12-24',
        stops: [stop('a', { cost: 100, costScope: 'person' }), stop('b', { cost: 50 }), stop('c', { cost: 999, skipped: true })],
        legs: [{ id: 'l1', fromStopId: 'a', toStopId: 'b', durationMin: 10, distanceKm: 1, cost: 10, costScope: 'person', geometry: [] }],
      },
      { ...day, id: 'd2', date: '2026-12-25', stops: [stop('d', { cost: 20 })], legs: [] },
    ],
  };
}

test('running cost includes party size, legs and earlier days, and matches the summary', () => {
  const trip = twoDayTrip();
  const result = simulateTrip(trip.days, scenario, trip.budget, trip.partySize);
  expect(result.days[0].timeline.map((item) => item.costSoFar)).toEqual([300, 380]);
  expect(result.days[1].timeline.map((item) => item.costSoFar)).toEqual([400]);
  expect(result.totalCost).toBe(400);
  expect(summarizeCosts(trip).total).toBe(400);
});

test('public trips drop identity and private data', () => {
  const trip: Trip = {
    ...twoDayTrip(),
    ownerId: 'user-a',
    homeAddress: 'secret-home',
    votes: { a: ['user-a'] },
    expenses: [{ id: 'e', label: 'secret-expense', amount: 1, scope: 'group', kind: 'other', dayId: 'd1' }],
    tickets: [{ id: 't', title: 'x', code: 'secret-ticket' }],
    journal: [{ id: 'j', text: 'secret-journal', createdAt: 1 }],
  };
  trip.days[0].stops[0].bookingCode = 'secret-booking';
  trip.days[0].stops[0].privateNote = 'secret-note';
  const raw = JSON.stringify(toPublicTrip(trip));
  expect(raw).not.toContain('secret-');
  expect(raw).not.toContain('user-a');
});
