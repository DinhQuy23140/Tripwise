import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Reviews } from '@/components/Reviews';
import { STOP_ICONS } from '@/components/StopCard';
import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { PUBLIC_LIBRARY_ENABLED } from '@/lib/flags';
import { formatMoney, localizedName } from '@/lib/format';
import { useAppStore } from '@/store/app-store';

export default function DestinationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore((state) => state.locale);
  const destination = useAppStore((state) => state.destinations.find((item) => item.id === id));
  const favorite = useAppStore((state) => state.favorites.includes(id));
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const activities = useAppStore((state) => state.activities).filter((item) => item.destinationId === id);

  if (!destination) {
    return (
      <Screen>
        <Body>{t('status.empty')}</Body>
      </Screen>
    );
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{localizedName(destination.name, locale)}</Title>
          <Body>{localizedName(destination.summary, locale)}</Body>
          <Body>{formatMoney(destination.estimatedCost, locale)}</Body>
          <Body>{localizedName(destination.indoorTips, locale)}</Body>
          <Body>
            {destination.source} · {destination.updatedAt}
          </Body>
          <Body>
            {t('destination.goodMonths')}: {destination.goodMonths.join(', ')}
          </Body>
          <Body>
            {t('destination.rainyMonths')}: {destination.rainyMonths.join(', ')}
          </Body>
          <Button label={favorite ? t('favorite.remove') : t('favorite.add')} tone="secondary" onPress={() => void toggleFavorite(destination.id)} />
          {activities.map((activity) => (
            <Card key={activity.id}>
              <Body>
                {STOP_ICONS[activity.kind]} {localizedName(activity.name, locale)} · {t(`stop.${activity.kind}`)}
              </Body>
              <Body>
                {t('sim.minutes', { count: activity.durationMin })} · {formatMoney(activity.cost, locale)} · {activity.indoor ? t('stop.indoor') : t('stop.outdoor')}
              </Body>
              {activity.months.length && activity.months.length < 12 ? (
                <Body>
                  {t('destination.months')}: {activity.months.join(', ')}
                </Body>
              ) : null}
              <Button
                label={`${t('explore.add')}: ${localizedName(activity.name, locale)}`}
                tone="secondary"
                onPress={() => router.push({ pathname: '/trip/new', params: { destinationId: destination.id, activityId: activity.id } })}
              />
            </Card>
          ))}
          <Button label={t('explore.add')} onPress={() => router.push({ pathname: '/trip/new', params: { destinationId: destination.id } })} />
          {PUBLIC_LIBRARY_ENABLED ? <Reviews destinationId={destination.id} /> : null}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
