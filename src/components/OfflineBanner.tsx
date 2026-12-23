import { useNetworkState } from 'expo-network';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '@/hooks/use-palette';
import { space } from '@/theme/tokens';

import { Icon } from './Icon';
import { Txt } from './ui';

export function OfflineBanner() {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const insets = useSafeAreaInsets();
  const network = useNetworkState();
  // The state is unknown for a moment after start, which must not look like being offline.
  if (network.isConnected !== false) return null;
  return (
    <View role="alert" style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top + space.sm, paddingBottom: space.sm, paddingHorizontal: space.lg, backgroundColor: colors.warningSoft }}>
      <Icon name="cloud-offline-outline" size={18} color={colors.warning} />
      <Txt size="sm" weight="600" style={{ flexShrink: 1 }}>
        {t('status.offline')}
      </Txt>
    </View>
  );
}
