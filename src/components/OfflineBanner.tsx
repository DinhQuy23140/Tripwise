import { useNetworkState } from 'expo-network';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '@/hooks/use-palette';

export function OfflineBanner() {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const insets = useSafeAreaInsets();
  const network = useNetworkState();
  // The state is unknown for a moment after start, which must not look like being offline.
  if (network.isConnected !== false) return null;
  return (
    <View accessibilityRole="alert" style={{ paddingTop: insets.top + 8, paddingBottom: 8, paddingHorizontal: 16, backgroundColor: colors.warning }}>
      <Text style={{ color: colors.onPrimary, fontWeight: '700', textAlign: 'center' }}>{t('status.offline')}</Text>
    </View>
  );
}
