import type { Leg, Trip } from './types';

type RemoteLeg = Omit<Leg, 'geometry'> & { geometry: number[] };
export type RemoteTrip = Omit<Trip, 'days'> & { days: (Omit<Trip['days'][number], 'legs'> & { legs: RemoteLeg[] })[] };

/** Firestore rejects nested arrays and undefined values, so coordinates become one flat list. */
export function toRemoteTrip(trip: Trip): RemoteTrip {
  const remote = {
    ...trip,
    days: trip.days.map((day) => ({ ...day, legs: day.legs.map((leg) => ({ ...leg, geometry: leg.geometry.flat() })) })),
  };
  return JSON.parse(JSON.stringify(remote)) as RemoteTrip;
}

export function fromRemoteTrip(remote: RemoteTrip): Trip {
  return {
    ...remote,
    days: remote.days.map((day) => ({
      ...day,
      legs: day.legs.map((leg) => {
        const geometry: [number, number][] = [];
        for (let index = 0; index + 1 < leg.geometry.length; index += 2) {
          geometry.push([leg.geometry[index], leg.geometry[index + 1]]);
        }
        return { ...leg, geometry };
      }),
    })),
  };
}

/** Keeps the newest copy of each trip. */
export function mergeTrips(local: Trip[], remote: Trip[]): Trip[] {
  const merged = new Map(local.map((trip) => [trip.id, trip]));
  for (const trip of remote) {
    const current = merged.get(trip.id);
    if (!current || trip.updatedAt >= current.updatedAt) merged.set(trip.id, trip);
  }
  return [...merged.values()];
}
