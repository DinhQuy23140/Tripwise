import { draftTrip } from '../../src/lib/draft';
import { positionOnRoute } from '../../src/lib/geo';
import { recommendDestinations } from '../../src/lib/recommend';
import { sampleActivities, sampleDestination } from '../fixtures/sample';

test('route interpolation returns a bearing', () => {
  const point = positionOnRoute(
    [
      [107.57, 16.47],
      [107.59, 16.46],
    ],
    0.5,
  );
  expect(point).toBeTruthy();
  expect(typeof point?.bearing).toBe('number');
});

test('recommendation explains season and budget', () => {
  const [first] = recommendDestinations([sampleDestination], {
    month: 2,
    budget: 3000000,
    days: 2,
    interests: ['culture'],
    partySize: 2,
    locale: 'vi',
  });
  expect(first?.reasons.includes('season')).toBe(true);
});

test('draft itinerary is checked by the simulator', () => {
  const draft = draftTrip({
    ownerId: 'user-a',
    authorName: 'Tester',
    destination: sampleDestination,
    activities: sampleActivities,
    days: 2,
    budget: 3000000,
    partySize: 2,
    startDate: '2026-12-24',
  });
  expect(draft.trip.days.length).toBe(2);
  expect(draft.feasible).toBe(draft.warnings.length === 0);
  // The second day starts at the first night's lodging.
  expect(draft.trip.days[1].legs[0].fromStopId).toBe(draft.trip.days[0].stops.at(-1)?.id);
});
