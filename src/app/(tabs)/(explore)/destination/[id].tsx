import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { MoreText } from '@/components/MoreText';
import { Page } from '@/components/Page';
import { Reviews } from '@/components/Reviews';
import { KIND_ICONS } from '@/components/StopRow';
import { Body, Button, Card, IconButton, ListRow, StateView, Stats, Title } from '@/components/ui';
import { destinationScene } from '@/lib/covers';
import { PUBLIC_LIBRARY_ENABLED } from '@/lib/flags';
import { formatDuration, formatMoney, localizedName } from '@/lib/format';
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
      <Page title={t('trip.destination')} back="/">
        <StateView icon="location-outline" title={t('explore.missing')} action={<Button label={t('nav.explore')} onPress={() => router.replace('/')} />} />
      </Page>
    );
  }
  const tips = localizedName(destination.indoorTips, locale);
  const unknown = t('common.unknown');

  return (
    <Page
      title={localizedName(destination.name, locale)}
      image={destinationScene(destination)}
      back="/"
      right={(color, background) => (
        <IconButton icon={favorite ? 'heart' : 'heart-outline'} label={favorite ? t('favorite.remove') : t('favorite.add')} color={color} background={background} size={44} onPress={() => void toggleFavorite(destination.id)} />
      )}
      action={<Button icon="add" label={t('explore.add')} onPress={() => router.push({ pathname: '/trip/new', params: { destinationId: destination.id } })} />}
    >
      <Card>
        <MoreText>{localizedName(destination.summary, locale)}</MoreText>
        <Stats
          items={[
            { label: t('cost.person'), value: destination.estimatedCost > 0 ? formatMoney(destination.estimatedCost, locale) : unknown },
            { label: t('destination.goodMonths'), value: destination.goodMonths.join(', ') || unknown },
            { label: t('destination.rainyMonths'), value: destination.rainyMonths.join(', ') || unknown },
          ]}
        />
        {tips ? <Body>{tips}</Body> : null}
        <Body>
          {t('common.source')}: {destination.source} · {destination.updatedAt}
        </Body>
      </Card>
      <Card>
        <Title>{t('destination.activities')}</Title>
        {activities.length ? (
          <View>
            {activities.map((activity, index) => (
              <ListRow
                key={activity.id}
                icon={KIND_ICONS[activity.kind]}
                title={localizedName(activity.name, locale)}
                sub={[
                  t(`stop.${activity.kind}`),
                  formatDuration(activity.durationMin, t),
                  formatMoney(activity.cost, locale),
                  activity.indoor ? t('stop.indoor') : t('stop.outdoor'),
                  activity.months.length && activity.months.length < 12 ? `${t('destination.months')} ${activity.months.join(', ')}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
                last={index === activities.length - 1}
                right={
                  <IconButton
                    icon="add"
                    label={`${t('explore.add')}: ${localizedName(activity.name, locale)}`}
                    onPress={() => router.push({ pathname: '/trip/new', params: { destinationId: destination.id, activityId: activity.id } })}
                  />
                }
              />
            ))}
          </View>
        ) : (
          <Body>{unknown}</Body>
        )}
        <Body>{t('sim.disclaimer')}</Body>
      </Card>
      {PUBLIC_LIBRARY_ENABLED ? <Reviews destinationId={destination.id} /> : null}
    </Page>
  );
}
