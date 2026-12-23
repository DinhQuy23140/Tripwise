import { formatDate, formatDuration, formatMinutes, formatMoney } from './format';
import { insertRestBefore, moveStopToDay, patchStop, relinkTrip } from './itinerary';
import type { simulateTrip } from './simulate';
import type { LocaleCode, SimulationWarning, Stop, Trip } from './types';

type Translate = (key: string, values?: Record<string, unknown>) => string;

export type TripWarning = {
  key: string;
  type: SimulationWarning['type'];
  dayIndex: number;
  stopId?: string;
  /** What happened, where, and how to solve it. */
  text: string;
  /** One press that solves it. Without `apply` the fix needs a choice: `find` opens the search for a place to sleep. */
  fix?: { label: string; apply?: (trip: Trip) => Trip; find?: 'lodging' };
};

function restStop(name: string, before: Stop, previous: Stop | undefined): Stop {
  const located = before.lat != null && before.lng != null && previous?.lat != null && previous.lng != null;
  return {
    id: `stop-${Date.now()}`,
    kind: 'rest',
    name,
    // Halfway along the straight line, until the user picks a real place.
    lat: located ? ((before.lat as number) + (previous?.lat as number)) / 2 : null,
    lng: located ? ((before.lng as number) + (previous?.lng as number)) / 2 : null,
    durationMin: 20,
    cost: 0,
    costUnset: true,
    costScope: 'person',
    fixedStart: null,
    openMinutes: null,
    closeMinutes: null,
    indoor: true,
    placeId: null,
    arrived: false,
    skipped: false,
  };
}

export function listWarnings(trip: Trip, result: ReturnType<typeof simulateTrip>, locale: LocaleCode, t: Translate): TripWarning[] {
  const clock = (value: unknown) => formatMinutes(Number(value), locale);
  const money = (value: unknown) => formatMoney(Number(value), locale);
  const dayName = (index: number) => t('trip.dayNumber', { number: index + 1 });

  const describe = (warning: SimulationWarning, dayIndex: number): Omit<TripWarning, 'key' | 'type' | 'dayIndex' | 'stopId'> => {
    const day = trip.days[dayIndex];
    const at = day?.stops.findIndex((stop) => stop.id === warning.stopId) ?? -1;
    const stop = day?.stops[at];
    const name = stop?.name ?? '';
    const p = warning.params ?? {};
    switch (warning.type) {
      case 'OVERLAP': {
        const start = Number(p.fixedStart ?? p.start);
        const arrive = Number(p.arrive ?? p.previousLeave);
        return {
          text: t('warn.overlap', { name, start: clock(start), arrive: clock(arrive) }),
          fix: { label: t('warn.fix.moveTo', { time: clock(arrive) }), apply: (value) => patchStop(value, warning.stopId ?? '', { fixedStart: arrive }) },
        };
      }
      case 'HOURS_HINT': {
        const open = Number(p.open);
        const early = Number(p.start) < open;
        return {
          text: t(early ? 'warn.early' : 'warn.late', { name, start: clock(p.start), open: clock(open), close: clock(p.close) }),
          fix: early ? { label: t('warn.fix.moveTo', { time: clock(open) }), apply: (value) => patchStop(value, warning.stopId ?? '', { fixedStart: open }) } : undefined,
        };
      }
      case 'NEED_REST':
        return {
          text: t('warn.rest', { name, time: formatDuration(Number(p.minutes), t) }),
          fix: stop && {
            label: t('trip.acceptRest'),
            apply: (value) =>
              relinkTrip({ ...value, days: value.days.map((item) => (item.id === day.id ? insertRestBefore(item, stop.id, restStop(t('stop.rest'), stop, day.stops[at - 1]), value.transport) : item)) }),
          },
        };
      case 'TOO_DENSE': {
        const last = day?.stops.findLast((item) => item.kind !== 'lodging' && item.fixedStart == null);
        const target = trip.days[dayIndex + 1];
        return {
          text: t('warn.dense', { day: dayName(dayIndex), end: clock(p.endsAt), limit: clock(p.limit) }),
          fix: last && target ? { label: t('warn.fix.moveStop', { name: last.name, day: dayName(dayIndex + 1) }), apply: (value) => moveStopToDay(value, last.id, target.id) } : undefined,
        };
      }
      case 'NO_LODGING':
        return { text: t('warn.lodging', { day: dayName(dayIndex), date: formatDate(day?.date ?? '', locale) }), fix: { label: t('warn.fix.lodging'), find: 'lodging' } };
      case 'OVER_BUDGET':
        return {
          text: t('warn.budget', { total: money(p.totalCost), budget: money(p.budget), over: money(Number(p.totalCost) - Number(p.budget)) }),
          fix: { label: t('warn.fix.budget', { total: money(p.totalCost) }), apply: (value) => ({ ...value, budget: Number(p.totalCost) }) },
        };
      default:
        return { text: t(`warn.${warning.type}`) };
    }
  };

  const perDay = result.days.flatMap((day, dayIndex) => day.warnings.map((warning) => ({ warning, dayIndex })));
  // Trip-wide warnings follow the ones of each day in the simulator's own list.
  const whole = result.warnings.slice(perDay.length).map((warning) => ({ warning, dayIndex: Math.max(0, trip.days.findIndex((day) => day.id === warning.params?.dayId)) }));
  return [...perDay, ...whole].map(({ warning, dayIndex }, index) => ({
    key: `${warning.type}-${warning.stopId ?? dayIndex}-${index}`,
    type: warning.type,
    dayIndex,
    stopId: warning.stopId,
    ...describe(warning, dayIndex),
  }));
}
