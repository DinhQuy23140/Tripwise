import { localizedName } from './format';
import { haversineKm } from './geo';
import type { Destination, LocaleCode } from './types';

export type RecommendInput = {
  month: number;
  /** Budget of the whole group for the whole trip; 0 means no limit. */
  budget: number;
  days: number;
  interests: string[];
  partySize: number;
  locale: LocaleCode;
  home?: { lat: number; lng: number } | null;
};

export type Recommendation = {
  destination: Destination;
  score: number;
  reasons: string[];
  rainWarning: boolean;
  peakWarning: boolean;
  /** Straight-line distance from the starting point. */
  distanceKm: number | null;
};

const PEAK_MONTHS = [12, 1, 2];
const NEAR_KM_PER_DAY = 150;

export function recommendDestinations(destinations: Destination[], input: RecommendInput): Recommendation[] {
  return destinations
    .map((destination) => {
      const reasons: string[] = [];
      let score = 0;
      const rainy = destination.rainyMonths.includes(input.month);
      const peak = PEAK_MONTHS.includes(input.month);
      if (destination.goodMonths.includes(input.month)) {
        score += 3;
        reasons.push('season');
      }
      if (rainy) {
        score -= 2;
        reasons.push('rain');
      }
      if (input.budget <= 0 || destination.estimatedCost * Math.max(1, input.partySize) <= input.budget) {
        score += 2;
        reasons.push('budget');
      } else {
        score -= 1;
      }
      if (input.interests.some((interest) => destination.tags.includes(interest))) {
        score += 2;
        reasons.push('interest');
      }
      const distanceKm = input.home ? Math.round(haversineKm(input.home, destination)) : null;
      if (distanceKm != null) {
        // A longer trip leaves more time to travel, so "near" grows with the number of days.
        if (distanceKm <= NEAR_KM_PER_DAY * Math.max(1, input.days)) {
          score += 1;
          reasons.push('near');
        } else {
          score -= 1;
        }
      }
      if (peak) reasons.push('peak');
      return { destination, score, reasons, rainWarning: rainy, peakWarning: peak, distanceKm };
    })
    .sort(
      (a, b) =>
        b.score - a.score || localizedName(a.destination.name, input.locale).localeCompare(localizedName(b.destination.name, input.locale)),
    );
}
