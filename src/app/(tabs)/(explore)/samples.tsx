import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DayRows } from '@/components/DayRows';
import { Disclosure } from '@/components/Disclosure';
import { Page } from '@/components/Page';
import { Body, Button, Card, StateView, Txt } from '@/components/ui';
import { coverSource } from '@/lib/covers';
import { formatMoney } from '@/lib/format';
import { localIsoDate, newTripId, withStartDate } from '@/lib/tripDates';
import { tripMetrics } from '@/lib/tripMetrics';
import type { Trip } from '@/lib/types';
import { useAppStore } from '@/store/app-store';
import { space } from '@/theme/tokens';

export default function SamplesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore((state) => state.locale);
  const destinations = useAppStore((state) => state.destinations);
  const itineraries = useAppStore((state) => state.itineraries);
  const saveTrip = useAppStore((state) => state.saveTrip);
  const user = useAppStore((state) => state.user);

  function copyTrip(trip: Trip) {
    const copy = {
      ...withStartDate(trip, localIsoDate()),
      id: newTripId(),
      ownerId: user?.uid ?? 'guest',
      memberIds: [user?.uid ?? 'guest'],
      roles: { [user?.uid ?? 'guest']: 'owner' as const },
      sourceAuthorName: trip.authorName,
    };
    return saveTrip(copy).then(() => router.push(`/trip/${copy.id}`));
  }

  return (
    <Page title={t('sample.title')} subtitle={t('sample.subtitle')} image="terraces" back="/">
      {itineraries.length ? null : <StateView icon="document-text-outline" title={t('status.empty')} />}
      {itineraries.map((trip) => {
        const { costs, priced, stops } = tripMetrics(trip);
        return (
          <Card key={trip.id} style={{ padding: 0, gap: 0 }}>
            <Image source={coverSource(trip, destinations.find((item) => item.id === trip.destinationId))} style={{ width: '100%', aspectRatio: 16 / 9 }} contentFit="cover" aria-hidden />
            <View style={{ padding: space.lg, gap: space.sm }}>
              <Txt size="lg" weight="700">
                {trip.title}
              </Txt>
              <Body>{[t('trip.dayCount', { count: trip.days.length }), t('sample.stops', { count: stops }), priced ? formatMoney(costs.total, locale) : t('trip.noCost')].join(' · ')}</Body>
              <Button icon="copy-outline" label={t('trip.copy')} onPress={() => copyTrip(trip)} />
              <Disclosure id={`sample-${trip.id}`} title={t('trip.timeline')} summary={trip.days.flatMap((day) => day.stops.map((stop) => stop.name)).join(', ')}>
                {trip.days.map((day, index) => (
                  <DayRows key={day.id} trip={trip} index={index} locale={locale} />
                ))}
              </Disclosure>
            </View>
          </Card>
        );
      })}
      <Body>{t('sim.disclaimer')}</Body>
    </Page>
  );
}
