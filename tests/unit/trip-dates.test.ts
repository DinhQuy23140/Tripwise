import { pickCurrentDay, withStartDate } from '@/lib/tripDates';

import { sampleTrip } from '../fixtures/sample';

function tripWithDates(id: string, dates: string[]) {
  const base = sampleTrip();
  return { ...base, id, days: dates.map((date, index) => ({ ...base.days[0], id: `${id}-${index}`, date })) };
}

test('changing the start date moves every day, across a month end', () => {
  const moved = withStartDate(tripWithDates('a', ['2026-01-01', '2026-01-02', '2026-01-03']), '2026-02-27');
  expect(moved.days.map((day) => day.date)).toEqual(['2026-02-27', '2026-02-28', '2026-03-01']);
});

test('a half-typed start date leaves the days alone', () => {
  const trip = withStartDate(tripWithDates('a', ['2026-01-01']), '2026-0');
  expect(trip.startDate).toBe('2026-0');
  expect(trip.days[0].date).toBe('2026-01-01');
});

test('picks today first, then the next day, then the latest past day', () => {
  const trips = [tripWithDates('late', ['2026-05-10']), tripWithDates('now', ['2026-05-01', '2026-05-02'])];
  expect(pickCurrentDay(trips, '2026-05-02')).toMatchObject({ trip: { id: 'now' }, dayIndex: 1 });
  expect(pickCurrentDay(trips, '2026-05-03')).toMatchObject({ trip: { id: 'late' }, dayIndex: 0 });
  expect(pickCurrentDay(trips, '2026-06-01')).toMatchObject({ trip: { id: 'late' } });
  expect(pickCurrentDay([], '2026-06-01')).toBeNull();
});
