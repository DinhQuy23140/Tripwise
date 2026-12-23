import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { space } from '@/theme/tokens';

import TripMap from './TripMap';
import type { TripMapProps } from './map-types';
import { Txt } from './ui';

/** The map always carries its credit line and the note on the two archipelagos. */
export function MapPanel({ children, ...props }: Omit<TripMapProps, 'dark'> & { dark?: boolean; children?: React.ReactNode }) {
  const { t } = useTranslation();
  const { mode, colors } = usePalette();
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <View style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <TripMap {...props} dark={props.dark ?? mode === 'dark'} />
        {children}
      </View>
      <View style={{ paddingHorizontal: space.lg, paddingVertical: space.xs, backgroundColor: colors.card }}>
        <Txt size="xs" color={colors.muted}>
          {t('map.attribution')}
        </Txt>
        <Txt size="xs" color={colors.muted}>
          {t('map.islands')}
        </Txt>
      </View>
    </View>
  );
}
