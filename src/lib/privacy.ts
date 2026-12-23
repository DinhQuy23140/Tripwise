import type { Trip } from './types';

export function toPublicTrip(trip: Trip): Trip {
  return {
    ...trip,
    startDate: '',
    days: trip.days.map((day) => ({
      ...day,
      date: '',
      stops: day.stops.map((stop) => ({
        ...stop,
        bookingCode: undefined,
        privateNote: undefined,
        actualArrive: undefined,
        arrived: false,
        skipped: false,
      })),
    })),
    memberIds: [],
    roles: {},
    packing: [],
    expenses: [],
    tickets: [],
    ownerId: '',
    votes: {},
    homeAddress: undefined,
    journal: [],
    people: [],
    packed: [],
    shareId: undefined,
  };
}
