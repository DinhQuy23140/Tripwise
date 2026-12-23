import { fromRemoteTrip, mergeTrips, toRemoteTrip } from '@/lib/firestoreTrip';

import { sampleTrip } from '../fixtures/sample';

function hasNestedArray(value: unknown): boolean {
  if (Array.isArray(value)) return value.some((item) => Array.isArray(item) || hasNestedArray(item));
  return value !== null && typeof value === 'object' && Object.values(value).some(hasNestedArray);
}

test('remote trips contain no nested arrays or undefined and convert back unchanged', () => {
  const trip = sampleTrip();
  expect(hasNestedArray(trip)).toBe(true);
  const remote = toRemoteTrip({ ...trip, homeAddress: undefined });
  expect(hasNestedArray(remote)).toBe(false);
  expect('homeAddress' in remote).toBe(false);
  expect(fromRemoteTrip(remote)).toEqual(trip);
});

test('merging keeps the newest copy and local-only trips', () => {
  const trip = { ...sampleTrip(), updatedAt: 10 };
  const merged = mergeTrips([trip, { ...trip, id: 'local' }], [{ ...trip, title: 'new', updatedAt: 11 }]);
  expect(merged.map((item) => [item.id, item.title])).toEqual([['trip-1', 'new'], ['local', trip.title]]);
  expect(mergeTrips([trip], [{ ...trip, title: 'old', updatedAt: 9 }])[0].title).toBe(trip.title);
});
