import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, Screen, Title } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { LEGAL_VERSION } from '@/lib/flags';
import { useAppStore } from '@/store/app-store';

const purposes = ['account', 'itinerary', 'analytics'] as const;

export default function ConsentScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = usePalette();
  const recordConsent = useAppStore((state) => state.recordConsent);
  const [checked, setChecked] = useState<Record<string, boolean>>({
    account: false,
    itinerary: false,
    analytics: false,
  });

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t('consent.title')}</Title>
          <Body>
            {t('legal.privacy')} · {LEGAL_VERSION}
          </Body>
          {purposes.map((purpose) => (
            <Pressable
              key={purpose}
              onPress={() => setChecked((current) => ({ ...current, [purpose]: !current[purpose] }))}
              style={{ minHeight: 48, justifyContent: 'center' }}
            >
              <Text style={{ color: colors.textPrimary }}>
                {checked[purpose] ? '☑' : '☐'} {t(`consent.${purpose}`)}
              </Text>
            </Pressable>
          ))}
          <Button
            label={t('consent.accept')}
            disabled={!checked.account || !checked.itinerary}
            onPress={() => {
              void Promise.all(purposes.map((purpose) => recordConsent(purpose, Boolean(checked[purpose])))).then(() =>
                router.replace('/trips'),
              );
            }}
          />
          <Button
            label={t('consent.withdraw')}
            tone="secondary"
            onPress={() => {
              void Promise.all(purposes.map((purpose) => recordConsent(purpose, false)));
            }}
          />
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
