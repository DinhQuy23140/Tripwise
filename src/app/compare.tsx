import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { summarizeCosts } from '@/lib/costs';
import { formatMoney, localizedName } from '@/lib/format';
import { feasibilityScore } from '@/lib/itinerary';
import { simulateTrip } from '@/lib/simulate';
import type { Trip } from '@/lib/types';
import { useAppStore } from '@/store/app-store';

/** Adds or removes an id and keeps the most recent `limit` choices. */
function toggle(current: string[], id: string, limit: number) {
  return current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(-limit);
}

function measure(trip: Trip) {
  const scenario = { delayMinutes: 0, rain: false, peakFactor: trip.peakFactor ?? 1, bufferMinutes: trip.bufferMinutes ?? 0 };
  const result = simulateTrip(trip.days, scenario, trip.budget, trip.partySize);
  const stops = trip.days.reduce((sum, day) => sum + day.stops.filter((stop) => !stop.skipped).length, 0);
  return {
    costs: summarizeCosts(trip),
    distance: result.days.reduce((sum, day) => sum + day.distanceKm, 0),
    drive: result.days.reduce((sum, day) => sum + day.driveMinutes, 0),
    stops,
    warnings: result.warnings.length,
    score: feasibilityScore(result.warnings.length, stops),
  };
}

export default function CompareScreen() {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const destinations = useAppStore((state) => state.destinations);
  const trips = useAppStore((state) => state.trips);
  const [selected, setSelected] = useState<string[]>([]);
  const [tripIds, setTripIds] = useState<string[]>([]);
  const chosen = destinations.filter((item) => selected.includes(item.id));
  const pair = tripIds.flatMap((id) => trips.filter((trip) => trip.id === id));
  const [left, right] = pair.map(measure);

  const rows = left && right
    ? [
        [t('cost.total'), formatMoney(left.costs.total, locale), formatMoney(right.costs.total, locale)],
        [t('cost.perPerson'), formatMoney(left.costs.perPerson, locale), formatMoney(right.costs.perPerson, locale)],
        [t('compare.distance'), `${left.distance.toFixed(1)} km`, `${right.distance.toFixed(1)} km`],
        [t('compare.drive'), t('sim.minutes', { count: left.drive }), t('sim.minutes', { count: right.drive })],
        [t('compare.stops'), String(left.stops), String(right.stops)],
        [t('compare.warnings'), String(left.warnings), String(right.warnings)],
        [t('sim.feasible'), String(left.score), String(right.score)],
      ]
    : [];

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t('compare.title')}</Title>
          {destinations.map((destination) => (
            <Button
              key={destination.id}
              label={localizedName(destination.name, locale)}
              tone={selected.includes(destination.id) ? 'primary' : 'secondary'}
              onPress={() => setSelected((current) => toggle(current, destination.id, 3))}
            />
          ))}
          {chosen.map((destination) => (
            <Card key={destination.id}>
              <Body>{localizedName(destination.name, locale)}</Body>
              <Body>{formatMoney(destination.estimatedCost, locale)}</Body>
              <Body>
                {t('destination.goodMonths')}: {destination.goodMonths.join(', ')}
              </Body>
              <Body>
                {t('destination.rainyMonths')}: {destination.rainyMonths.join(', ')}
              </Body>
              <Body>{localizedName(destination.indoorTips, locale)}</Body>
            </Card>
          ))}
          <Title>{t('compare.trips')}</Title>
          <Body>{trips.length < 2 ? t('status.empty') : t('compare.pick')}</Body>
          {trips.map((trip) => (
            <Button
              key={trip.id}
              label={`${trip.title || trip.destinationName} · ${trip.startDate}`}
              tone={tripIds.includes(trip.id) ? 'primary' : 'secondary'}
              onPress={() => setTripIds((current) => toggle(current, trip.id, 2))}
            />
          ))}
          {rows.length ? (
            <Card>
              {[['', ...pair.map((trip) => trip.title || trip.destinationName)], ...rows].map((cells, index) => (
                <View key={cells[0] || 'header'} style={{ flexDirection: 'row', gap: 8, paddingVertical: 6, borderTopWidth: index ? 1 : 0, borderColor: colors.border }}>
                  {cells.map((cell, column) => (
                    <Text key={column} style={{ flex: 1, color: column ? colors.textPrimary : colors.textSecondary, fontWeight: index ? '400' : '700' }}>
                      {cell}
                    </Text>
                  ))}
                </View>
              ))}
            </Card>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
