import { summarizeCosts } from './costs';
import { toPublicTrip } from './privacy';
import type { PublicTrip, Trip } from './types';

const PREFIX = 'public-';

export const publicTripId = (tripId: string) => `${PREFIX}${tripId}`;
export const isPublicTripId = (id: string) => id.startsWith(PREFIX);

export function toPublication(trip: Trip): PublicTrip {
  return {
    id: publicTripId(trip.id),
    ownerId: trip.ownerId,
    authorName: trip.authorName,
    status: 'visible',
    createdAt: Date.now(),
    trip: { ...toPublicTrip(trip), visibility: 'public' },
  };
}

export type LibraryFilter = { query: string; maxDays: number; maxBudget: number; blocked: string[] };

/** A limit of 0 means no limit. */
export function filterLibrary(items: PublicTrip[], filter: LibraryFilter): PublicTrip[] {
  const keyword = filter.query.trim().toLowerCase();
  return items
    .filter((item) => {
      if (item.status !== 'visible' || filter.blocked.includes(item.ownerId)) return false;
      if (filter.maxDays > 0 && item.trip.days.length > filter.maxDays) return false;
      if (filter.maxBudget > 0 && summarizeCosts(item.trip).total > filter.maxBudget) return false;
      return !keyword || `${item.trip.title} ${item.trip.destinationName} ${item.authorName}`.toLowerCase().includes(keyword);
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}
