import { draftTrip, repairDraft, tripFromPlan, type DraftOptions } from '../../src/lib/draft';
import { buildIcs, buildPdfHtml, pdfContent } from '../../src/lib/exportFiles';
import { accountSchema, draftSchema } from '../../src/lib/formSchemas';
import { filterLibrary, isPublicTripId, toPublication } from '../../src/lib/library';
import { mapImageStyle, tripBounds } from '../../src/lib/mapImageStyle';
import { recommendDestinations } from '../../src/lib/recommend';
import type { PublicTrip } from '../../src/lib/types';
import en from '../../locales/en.json';
import ja from '../../locales/ja.json';
import vi from '../../locales/vi.json';
import { sampleActivities, sampleDestination, sampleTrip } from '../fixtures/sample';

const translate = (table: Record<string, string>) => (key: string) => table[key] ?? key;
const options: DraftOptions = {
  ownerId: 'user-a',
  authorName: 'Tester',
  destination: sampleDestination,
  activities: sampleActivities,
  days: 2,
  budget: 10_000_000,
  partySize: 2,
  startDate: '2026-12-31',
};

test('the three languages have the same keys', () => {
  // Only English has a separate singular form.
  const english = Object.keys(en).filter((key) => !key.endsWith('_one'));
  expect(english.sort()).toEqual(Object.keys(vi).sort());
  expect(Object.keys(ja).sort()).toEqual(Object.keys(vi).sort());
});

test('PDF and calendar use the chosen language', () => {
  const trip = sampleTrip();
  expect(pdfContent(trip, 'ja', translate(ja)).byKindHeading).toBe(ja['cost.byKind']);
  const html = buildPdfHtml({ ...trip, title: '<b>x</b>' }, 'en', 'data:image/png;base64,AA', translate(en));
  expect(html).toContain(en['cost.byDay']);
  expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
  expect(html).toContain('<img src="data:image/png;base64,AA">');
  expect(html).toContain('Quần đảo Hoàng Sa · Quần đảo Trường Sa');
  expect(html).not.toContain(vi['cost.byDay']);
  expect(buildIcs(trip, 'en', translate(en))).toContain(`DESCRIPTION:${en['stop.visit']}`);
});

test('calendar times past midnight move to the next date', () => {
  const trip = sampleTrip();
  trip.days = [{ ...trip.days[0], startMinutes: 23 * 60, legs: [], stops: [{ ...trip.days[0].stops[0], durationMin: 120 }] }];
  const ics = buildIcs(trip, 'vi', translate(vi));
  expect(ics).toContain('DTSTART;TZID=Asia/Ho_Chi_Minh:20261224T230000');
  expect(ics).toContain('DTEND;TZID=Asia/Ho_Chi_Minh:20261225T010000');
});

test('the PDF map keeps every stop and both archipelagos', () => {
  const trip = sampleTrip();
  const [west, south, east, north] = tripBounds(trip)!;
  for (const stop of trip.days[0].stops) {
    expect(stop.lng! > west && stop.lng! < east && stop.lat! > south && stop.lat! < north).toBe(true);
  }
  const style = JSON.stringify(mapImageStyle({ version: 8, sources: {}, layers: [] }, trip, 'ja'));
  expect(style).toContain('Quần đảo Hoàng Sa');
  expect(style).toContain('Quần đảo Trường Sa');
  expect(tripBounds({ ...trip, days: [] })).toBeNull();
});

test('a draft starts the next day from the lodging and crosses the year', () => {
  const { trip } = draftTrip(options);
  expect(trip.days.map((day) => day.date)).toEqual(['2026-12-31', '2027-01-01']);
  const lodging = trip.days[0].stops.at(-1)!;
  expect(lodging.kind).toBe('lodging');
  expect(trip.days[1].legs[0].fromStopId).toBe(lodging.id);
});

test('a model plan loses unknown and repeated ids, then gets a place to sleep', () => {
  const first = tripFromPlan(options, [['act-citadel', 'made-up', 'act-bun'], ['act-citadel', 'act-museum']]);
  expect(first.trip.days.map((day) => day.stops.map((stop) => stop.placeId))).toEqual([['act-citadel', 'act-bun'], ['act-museum']]);
  expect(first.warnings).toContain('NO_LODGING');
  const fixed = repairDraft(options, first);
  expect(fixed.warnings).not.toContain('NO_LODGING');
  expect(fixed.changes).toBeGreaterThan(0);
});

test('repair removes visits until an overfull day fits', () => {
  const activities = Array.from({ length: 12 }, (_, index) => ({ ...sampleActivities[0], id: `v${index}`, durationMin: 120, cost: 0, openMinutes: null, closeMinutes: null }));
  const crowded = { ...options, days: 1, activities };
  const first = tripFromPlan(crowded, [activities.map((item) => item.id)]);
  expect(first.feasible).toBe(false);
  const fixed = repairDraft(crowded, first);
  expect(fixed.warnings.length).toBeLessThan(first.warnings.length);
});

test('distance from home is part of the suggestion', () => {
  const input = { month: 2, budget: 5_000_000, days: 2, interests: [], partySize: 2, locale: 'vi' as const };
  const [near] = recommendDestinations([sampleDestination], { ...input, home: { lat: 16.05, lng: 108.2 } });
  const [far] = recommendDestinations([sampleDestination], { ...input, home: { lat: 10.78, lng: 106.7 } });
  expect(near.reasons).toEqual(expect.arrayContaining(['near', 'budget']));
  expect(far.reasons).not.toContain('near');
  expect(recommendDestinations([sampleDestination], { ...input, budget: 4_999_999 })[0].reasons).not.toContain('budget');
});

test('a published trip has no private data and the library filters it', () => {
  const trip = sampleTrip();
  trip.homeAddress = '1 Secret Street';
  trip.days[0].stops[0].privateNote = 'secret note';
  const post = toPublication(trip);
  expect(isPublicTripId(post.id)).toBe(true);
  expect(JSON.stringify(post)).not.toMatch(/Secret Street|secret note|2026-12-24/);
  const filter = { query: '', maxDays: 0, maxBudget: 0, blocked: [] as string[] };
  const hidden: PublicTrip = { ...post, id: 'public-2', status: 'hidden' };
  expect(filterLibrary([post, hidden], filter)).toEqual([post]);
  expect(filterLibrary([post], { ...filter, maxDays: 1 })).toEqual([]);
  expect(filterLibrary([post], { ...filter, blocked: ['user-a'] })).toEqual([]);
  expect(filterLibrary([post], { ...filter, query: 'huế' })).toEqual([post]);
});

test('forms reject empty and out-of-range values', () => {
  const values = { startDate: '2026-12-24', budget: '0', partySize: '2', days: '3' };
  expect(draftSchema.parse(values)).toEqual({ startDate: '2026-12-24', budget: 0, partySize: 2, days: 3 });
  for (const bad of [{ days: '' }, { days: '15' }, { partySize: '0' }, { budget: 'abc' }, { startDate: '2026-13-01' }]) {
    expect(draftSchema.safeParse({ ...values, ...bad }).success).toBe(false);
  }
  expect(accountSchema.safeParse({ name: '', email: 'a@b', password: '123456' }).success).toBe(false);
  expect(accountSchema.safeParse({ name: '', email: ' a@example.com ', password: '123456' }).success).toBe(true);
});
