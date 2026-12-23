import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { coverSource } from '@/lib/covers';
import { formatDate, formatMoney } from '@/lib/format';
import { tripMetrics, tripStatus } from '@/lib/tripMetrics';
import type { Trip } from '@/lib/types';
import { useAppStore } from '@/store/app-store';
import { onImage, radius, space } from '@/theme/tokens';

import { Icon } from './Icon';
import { Card, IconButton, Tag, Txt, pressStyle } from './ui';

/** The whole card opens the trip; everything else sits behind the menu button. */
export function TripCard({ trip, onPress, onMenu }: { trip: Trip; onPress: () => void; onMenu?: () => void }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const destination = useAppStore((state) => state.destinations.find((item) => item.id === trip.destinationId));
  const { costs, priced, warnings } = tripMetrics(trip);
  const status = tripStatus(trip);
  const title = trip.title || trip.destinationName;
  const facts = [formatDate(trip.startDate, locale, 'long'), t('trip.dayCount', { count: trip.days.length })].filter(Boolean).join(' · ');
  const cost = priced ? formatMoney(costs.total, locale) : t('trip.noCost');
  return (
    <Card style={{ padding: 0, gap: 0 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, facts, cost, t(`status.${status}`), warnings ? t('warn.count', { count: warnings }) : ''].filter(Boolean).join('. ')}
        onPress={onPress}
        style={({ pressed }) => pressStyle(pressed)}
      >
        <Image source={coverSource(trip, destination)} style={{ width: '100%', aspectRatio: 16 / 9 }} contentFit="cover" recyclingKey={trip.id} aria-hidden />
        <View style={{ padding: space.lg, gap: space.xs }}>
          <Txt size="lg" weight="700" numberOfLines={2}>
            {title}
          </Txt>
          <Txt size="sm" color={colors.muted}>
            {facts}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md, marginTop: space.xs }}>
            <Txt weight="600">{cost}</Txt>
            {warnings ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <Icon name="warning-outline" size={16} color={colors.warning} />
                <Txt size="sm" weight="600" color={colors.warning}>
                  {t('warn.count', { count: warnings })}
                </Txt>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
      <View style={{ position: 'absolute', top: space.md, left: space.md, pointerEvents: 'none', backgroundColor: colors.card, borderRadius: radius.md }}>
        <Tag label={t(`status.${status}`)} tone={status === 'past' || status === 'undated' ? 'muted' : 'accent'} />
      </View>
      {onMenu ? (
        <View style={{ position: 'absolute', top: space.sm, right: space.sm }}>
          <IconButton icon="ellipsis-vertical" label={`${t('common.moreActions')}: ${title}`} color={onImage.text} background={onImage.button} size={44} onPress={onMenu} />
        </View>
      ) : null}
    </Card>
  );
}
