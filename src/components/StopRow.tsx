import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { stopImage } from '@/lib/covers';
import { formatDistance, formatDuration, formatMinutes, formatMoney } from '@/lib/format';
import type { Leg, LocaleCode, Stop, StopKind, TimelineItem, TransportMode } from '@/lib/types';
import type { TripWarning } from '@/lib/warnings';
import { radius, space } from '@/theme/tokens';

import { FadeInView } from './FadeInView';
import { Icon, type IconName } from './Icon';
import { WarningList } from './WarningList';
import { Txt, pressStyle } from './ui';

export const KIND_ICONS: Record<StopKind | 'drive' | 'other', IconName> = {
  visit: 'camera-outline',
  meal: 'restaurant-outline',
  rest: 'cafe-outline',
  lodging: 'bed-outline',
  drive: 'car-outline',
  other: 'wallet-outline',
};
export const TRANSPORT_ICONS: Record<TransportMode, IconName> = { car: 'car-outline', motorbike: 'bicycle-outline', bus: 'bus-outline', walk: 'walk-outline' };

export function NumberDot({ number, size = 28 }: { number: number; size?: number }) {
  const { colors } = usePalette();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size="xs" weight="700" color={colors.onAccent} allowFontScaling={false}>
        {number}
      </Txt>
    </View>
  );
}

export type LegInfo = { leg: Leg; minutes: number; transport: TransportMode; onPress?: () => void };

/** One stop of the day with the way to the next one. The number matches the pin on the map. */
export function StopRow({
  stop,
  number,
  timing,
  leg,
  warnings = [],
  locale,
  selected,
  draggable,
  onPress,
  onFix,
}: {
  stop: Stop;
  number: number;
  timing?: TimelineItem;
  leg?: LegInfo;
  warnings?: TripWarning[];
  locale: LocaleCode;
  selected?: boolean;
  draggable?: boolean;
  onPress?: () => void;
  onFix?: (warning: TripWarning) => void;
}) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const time = timing ? `${formatMinutes(timing.arrive, locale)} – ${formatMinutes(timing.leave, locale)}` : '';
  const facts = [t(`stop.${stop.kind}`), formatDuration(stop.durationMin, t), stop.costUnset ? t('stop.noPrice') : stop.costScope === 'person' ? t('cost.each', { amount: formatMoney(stop.cost, locale) }) : formatMoney(stop.cost, locale)].join(' · ');
  return (
    <FadeInView index={number - 1}>
      <View style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: space.xs }}>
        <View style={{ width: 28, alignItems: 'center', paddingTop: space.md }}>
          <NumberDot number={number} />
          {leg ? <View style={{ flex: 1, width: 2, backgroundColor: colors.border, marginTop: space.xs, marginBottom: -space.sm }} /> : null}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: space.sm, paddingBottom: leg ? 0 : space.sm }}>
          <Pressable
            accessibilityRole={onPress ? 'button' : undefined}
            accessibilityLabel={`${number}. ${stop.name}. ${time}. ${facts}`}
            disabled={!onPress}
            onPress={onPress}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderRadius: radius.md }, selected && { backgroundColor: colors.soft, marginHorizontal: -space.sm, paddingHorizontal: space.sm }, pressStyle(pressed)]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              {time ? (
                <Txt size="sm" weight="600" color={colors.accent}>
                  {time}
                </Txt>
              ) : null}
              <Txt weight="600" numberOfLines={2} style={stop.skipped ? { textDecorationLine: 'line-through' } : undefined}>
                {stop.name}
              </Txt>
              <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}>
                <Icon name={KIND_ICONS[stop.kind]} size={15} color={colors.muted} />
                <Txt size="sm" color={colors.muted} style={{ flexShrink: 1 }}>
                  {facts}
                </Txt>
              </View>
            </View>
            <Image source={stopImage(stop)} style={{ width: 52, height: 52, borderRadius: radius.md }} contentFit="cover" aria-hidden />
            {draggable ? <Icon name="reorder-two" size={20} color={colors.muted} /> : null}
          </Pressable>
          <WarningList key={warnings.map((item) => item.type).join()} warnings={warnings} onFix={onFix} />
          {leg ? (
            <Pressable
              accessibilityRole={leg.onPress ? 'button' : undefined}
              disabled={!leg.onPress}
              onPress={leg.onPress}
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, pressStyle(pressed)]}
            >
              <Icon name={TRANSPORT_ICONS[leg.transport]} size={18} color={colors.muted} />
              <Txt size="sm" color={colors.muted} style={{ flex: 1 }}>
                {[formatDuration(leg.minutes, t), leg.leg.distanceKm ? formatDistance(leg.leg.distanceKm, locale) : t('trip.noDistance'), leg.leg.cost == null ? t('stop.noPrice') : formatMoney(leg.leg.cost, locale)].join(' · ')}
              </Txt>
              {leg.onPress ? <Icon name="chevron-forward" size={16} color={colors.muted} /> : null}
            </Pressable>
          ) : null}
        </View>
      </View>
    </FadeInView>
  );
}
