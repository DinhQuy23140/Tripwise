import { positionOnRoute } from './geo';
import type { DaySimulation, SimulationEvent, TripDay } from './types';

export type PlaybackSegment = {
  type: SimulationEvent['type'] | 'WAIT';
  from: number;
  to: number;
  weight: number;
  stopId?: string;
  legId?: string;
};

export type PlaybackFrame = {
  clock: number;
  segment: PlaybackSegment | null;
  vehicle: { lng: number; lat: number; bearing: number } | null;
};

const STILL_SHARE = 0.15;
const STILL_MAX = 12;

/** Driving plays at full length. Visits, rests, sleep and waiting are shortened on screen only. */
export function buildSegments(day: DaySimulation): PlaybackSegment[] {
  const segments: PlaybackSegment[] = [];
  const add = (segment: Omit<PlaybackSegment, 'weight'>) => {
    const minutes = segment.to - segment.from;
    if (minutes <= 0) return;
    segments.push({ ...segment, weight: segment.type === 'DRIVE' ? minutes : Math.max(1, Math.min(STILL_MAX, minutes * STILL_SHARE)) });
  };
  let clock = day.events[0]?.from ?? 0;
  for (const event of day.events) {
    if (event.from > clock) add({ type: 'WAIT', from: clock, to: event.from, stopId: event.stopId });
    add(event);
    clock = Math.max(clock, event.to);
  }
  return segments;
}

export function playbackSeconds(segments: PlaybackSegment[]): number {
  const total = segments.reduce((sum, segment) => sum + segment.weight, 0);
  return Math.max(12, Math.min(90, total * 0.25));
}

/** The vehicle moves only while driving, so the map always agrees with the trip clock. */
export function frameAt(day: TripDay, segments: PlaybackSegment[], progress: number): PlaybackFrame {
  const stopPosition = (stopId?: string) => {
    const stop = day.stops.find((item) => item.id === stopId);
    return stop?.lat != null && stop.lng != null ? { lng: stop.lng, lat: stop.lat, bearing: 0 } : null;
  };
  const total = segments.reduce((sum, segment) => sum + segment.weight, 0);
  let left = Math.max(0, Math.min(1, progress)) * total;
  for (const [index, segment] of segments.entries()) {
    if (left > segment.weight && index < segments.length - 1) {
      left -= segment.weight;
      continue;
    }
    const share = Math.min(1, left / segment.weight);
    const clock = Math.round(segment.from + share * (segment.to - segment.from));
    if (segment.type !== 'DRIVE') return { clock, segment, vehicle: stopPosition(segment.stopId) };
    const leg = day.legs.find((item) => item.id === segment.legId);
    return { clock, segment, vehicle: leg ? positionOnRoute(leg.geometry, share) : null };
  }
  return { clock: day.startMinutes, segment: null, vehicle: null };
}
