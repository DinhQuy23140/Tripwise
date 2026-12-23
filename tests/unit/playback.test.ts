import { changeTransport, insertStop, relinkTrip, removeStop } from '@/lib/itinerary';
import { buildSegments, frameAt } from '@/lib/playback';
import { simulate } from '@/lib/simulate';

import { sampleDay, sampleTrip } from '../fixtures/sample';

const scenario = { delayMinutes: 0, rain: false, peakFactor: 1, bufferMinutes: 0 };

test('the vehicle waits at the stop during a visit and moves while driving', () => {
  const day = sampleDay();
  const segments = buildSegments(simulate(day, day.legs, scenario));
  expect(segments.map((item) => item.type)).toEqual(['VISIT', 'DRIVE', 'WAIT', 'SLEEP']);
  const visit = frameAt(day, segments, 0.01);
  expect(visit.vehicle).toMatchObject({ lng: 107.5786, lat: 16.4698 });
  expect(visit.clock).toBeGreaterThanOrEqual(480);
  const end = frameAt(day, segments, 1);
  expect(end.clock).toBe(14 * 60 + 60);
  expect(end.vehicle).toMatchObject({ lng: 107.59, lat: 16.46 });
});

test('a day starts from the lodging of the night before', () => {
  const trip = sampleTrip();
  trip.days = [sampleDay(), { ...sampleDay({ id: 'day-2' }), stops: [{ ...sampleDay().stops[0], id: 'next' }], legs: [] }];
  const linked = relinkTrip(trip);
  expect(linked.days[1].legs[0]).toMatchObject({ fromStopId: 's2', toStopId: 'next' });
  const day = linked.days[1];
  expect(simulate(day, day.legs, scenario).timeline[0].arrive).toBe(480 + day.legs[0].durationMin);
});

test('editing keeps typed leg costs, and other stops go before lodging', () => {
  const trip = { ...sampleTrip(), days: [sampleDay()] };
  expect(changeTransport(trip, 'walk').days[0].legs[0].cost).toBe(50000);
  expect(relinkTrip(trip).days[0].legs[0].cost).toBe(50000);
  const stop = { ...sampleDay().stops[0], id: 'new' };
  expect(insertStop(trip, 'day-1', stop).days[0].stops.map((item) => item.id)).toEqual(['s1', 'new', 's2']);
  expect(insertStop(trip, 'day-1', stop, 's1').days[0].stops[0].id).toBe('new');
  expect(removeStop(trip, 's1').days[0].stops).toHaveLength(1);
});
