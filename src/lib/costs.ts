import type { CostBreakdown, Trip } from './types';

export function summarizeCosts(trip: Trip): CostBreakdown {
  const byKind: CostBreakdown['byKind'] = {
    visit: 0,
    meal: 0,
    rest: 0,
    lodging: 0,
    drive: 0,
  };
  let missingLegCosts = 0;
  const byDay = trip.days.map((day) => {
    let total = 0;
    for (const stop of day.stops) {
      if (stop.skipped) continue;
      const amount = stop.costScope === 'person' ? stop.cost * trip.partySize : stop.cost;
      byKind[stop.kind] += amount;
      total += amount;
    }
    for (const leg of day.legs) {
      if (leg.cost == null) {
        missingLegCosts += 1;
        continue;
      }
      const amount = leg.costScope === 'person' ? leg.cost * trip.partySize : leg.cost;
      byKind.drive += amount;
      total += amount;
    }
    return { dayId: day.id, date: day.date, total };
  });
  const total = byDay.reduce((sum, day) => sum + day.total, 0);
  const difference = trip.budget - total;
  const differencePercent = trip.budget === 0 ? 0 : Math.round((difference / trip.budget) * 100);
  return {
    total,
    perPerson: trip.partySize > 0 ? Math.round(total / trip.partySize) : total,
    byDay,
    byKind,
    budget: trip.budget,
    difference,
    differencePercent,
    overBudget: total > trip.budget,
    missingLegCosts,
  };
}
