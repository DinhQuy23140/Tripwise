import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';

export function AppNav() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = usePalette();
  const items = [
    ['/', t('nav.explore')],
    ['/trips', t('nav.trips')],
    ['/today', t('today.title')],
    ['/profile', t('nav.profile')],
  ] as const;
  return (
    <View
      style={{
        flexDirection: 'row',
        borderTopWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        // The screen's SafeAreaView already clears the system navigation bar.
        paddingBottom: 8,
      }}
    >
      {items.map(([href, label]) => (
        <Pressable
          key={href}
          onPress={() => router.push(href)}
          style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ color: colors.primary, fontSize: 13, fontWeight: '700', textAlign: 'center', paddingHorizontal: 4 }}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
