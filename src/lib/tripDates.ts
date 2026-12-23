import type { Trip } from './types';

export function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** Moves every day with the start date. Half-typed dates only change the field, so the days keep valid dates. */
export function withStartDate(trip: Trip, startDate: string): Trip {
  if (!isIsoDate(startDate)) return { ...trip, startDate };
  const start = Date.parse(`${startDate}T00:00:00Z`);
  return {
    ...trip,
    startDate,
    days: trip.days.map((day, index) => ({ ...day, date: new Date(start + index * 86_400_000).toISOString().slice(0, 10) })),
  };
}

export function localIsoDate(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Today's day if a trip covers it, then the nearest upcoming day, then the most recent past day. */
export function pickCurrentDay(trips: Trip[], today: string): { trip: Trip; dayIndex: number } | null {
  const all = trips
    .flatMap((trip) => trip.days.map((day, dayIndex) => ({ trip, dayIndex, date: day.date })))
    .sort((a, b) => a.date.localeCompare(b.date));
  return all.find((item) => item.date >= today) ?? all.at(-1) ?? null;
}

export const newTripId = () => `trip-${Date.now()}`;
