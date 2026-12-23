import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Page } from '@/components/Page';
import { Body, Button, Card, Chip, StateView, Title, Txt, Wrap } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { formatDate, formatDistance, formatDuration, formatMoney, localizedName } from '@/lib/format';
import { tripMetrics } from '@/lib/tripMetrics';
import { useAppStore } from '@/store/app-store';
import { space } from '@/theme/tokens';

/** Adds or removes an id and keeps the most recent `limit` choices. */
function toggle(current: string[], id: string, limit: number) {
  return current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(-limit);
}

/** The first column names the row; each other column is one item. */
function Table({ rows }: { rows: string[][] }) {
  const { colors } = usePalette();
  return (
    <View>
      {rows.map((cells, index) => (
        <View key={cells[0] || 'header'} style={{ flexDirection: 'row', gap: space.sm, paddingVertical: space.md, borderTopWidth: index ? StyleSheet.hairlineWidth : 0, borderColor: colors.border }}>
          {cells.map((cell, column) => (
            <Txt key={column} size="sm" weight={index ? '400' : '700'} color={column ? colors.text : colors.muted} style={{ flex: 1 }}>
              {cell}
            </Txt>
          ))}
        </View>
      ))}
    </View>
  );
}

export default function CompareScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore((state) => state.locale);
  const destinations = useAppStore((state) => state.destinations);
  const trips = useAppStore((state) => state.trips);
  const [selected, setSelected] = useState<string[]>([]);
  const [tripIds, setTripIds] = useState<string[]>([]);
  const chosen = destinations.filter((item) => selected.includes(item.id));
  const pair = tripIds.flatMap((id) => trips.filter((trip) => trip.id === id));
  const measured = pair.map(tripMetrics);
  const unknown = t('common.unknown');

  return (
    <Page title={t('compare.title')} image="lake" back="/" maxWidth={900}>
      <Card>
        <Title>{t('compare.trips')}</Title>
        {trips.length < 2 ? (
          <StateView icon="git-compare-outline" title={t('compare.needTwo')} action={<Button icon="add" label={t('trip.create')} tone="secondary" onPress={() => router.push('/trip/new')} />} />
        ) : (
          <>
            <Body>{t('compare.pick')}</Body>
            <Wrap label={t('compare.pick')}>
              {trips.map((trip) => (
                <Chip
                  key={trip.id}
                  role="checkbox"
                  label={[trip.title || trip.destinationName, formatDate(trip.startDate, locale)].filter(Boolean).join(' · ')}
                  selected={tripIds.includes(trip.id)}
                  onPress={() => setTripIds((current) => toggle(current, trip.id, 2))}
                />
              ))}
            </Wrap>
          </>
        )}
        {measured.length === 2 ? (
          <Table
            rows={[
              ['', ...pair.map((trip) => trip.title || trip.destinationName)],
              [t('cost.estimated'), ...measured.map((item) => (item.priced ? formatMoney(item.costs.total, locale) : unknown))],
              [t('cost.perPerson'), ...measured.map((item) => (item.priced ? formatMoney(item.costs.perPerson, locale) : unknown))],
              [t('compare.distance'), ...measured.map((item) => item.distanceKm ? formatDistance(item.distanceKm, locale) : unknown)],
              [t('compare.drive'), ...measured.map((item) => formatDuration(item.driveMinutes, t))],
              [t('compare.stops'), ...measured.map((item) => String(item.stops))],
              [t('compare.warnings'), ...measured.map((item) => String(item.warnings))],
              [t('sim.feasible'), ...measured.map((item) => (item.stops ? `${item.score}/100` : unknown))],
            ]}
          />
        ) : null}
      </Card>
      <Card>
        <Title>{t('compare.destinations')}</Title>
        <Body>{t('compare.pickDestinations')}</Body>
        <Wrap label={t('compare.destinations')}>
          {destinations.map((destination) => (
            <Chip key={destination.id} role="checkbox" label={localizedName(destination.name, locale)} selected={selected.includes(destination.id)} onPress={() => setSelected((current) => toggle(current, destination.id, 3))} />
          ))}
        </Wrap>
        {chosen.length ? (
          <Table
            rows={[
              ['', ...chosen.map((item) => localizedName(item.name, locale))],
              [t('cost.person'), ...chosen.map((item) => (item.estimatedCost > 0 ? formatMoney(item.estimatedCost, locale) : unknown))],
              [t('destination.goodMonths'), ...chosen.map((item) => item.goodMonths.join(', ') || unknown)],
              [t('destination.rainyMonths'), ...chosen.map((item) => item.rainyMonths.join(', ') || unknown)],
              [t('stop.indoor'), ...chosen.map((item) => localizedName(item.indoorTips, locale) || unknown)],
            ]}
          />
        ) : null}
      </Card>
      <Body>{t('sim.disclaimer')}</Body>
    </Page>
  );
}
