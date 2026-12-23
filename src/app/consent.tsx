import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Page } from '@/components/Page';
import { showToast } from '@/components/Toast';
import { Button, ListRow } from '@/components/ui';
import { LEGAL_VERSION } from '@/lib/flags';
import { useAppStore } from '@/store/app-store';

const purposes = ['account', 'itinerary', 'analytics'] as const;

export default function ConsentScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const recordConsent = useAppStore((state) => state.recordConsent);
  const [checked, setChecked] = useState<Record<string, boolean>>({ account: false, itinerary: false, analytics: false });
  const failed = () => showToast(t('auth.failed'), { failed: true });

  return (
    <Page title={t('consent.title')} subtitle={`${t('legal.privacy')} · ${LEGAL_VERSION}`} back="/profile" standalone>
      <View>
        {purposes.map((purpose) => (
          <ListRow
            key={purpose}
            role="checkbox"
            checked={checked[purpose]}
            icon={checked[purpose] ? 'checkbox' : 'square-outline'}
            title={t(`consent.${purpose}`)}
            sub={purpose === 'analytics' ? t('consent.optional') : t('consent.required')}
            onPress={() => setChecked((current) => ({ ...current, [purpose]: !current[purpose] }))}
          />
        ))}
      </View>
      <Button
        label={t('consent.accept')}
        disabled={!checked.account || !checked.itinerary}
        onPress={() => Promise.all(purposes.map((purpose) => recordConsent(purpose, Boolean(checked[purpose])))).then(() => router.replace('/trips'), failed)}
      />
      <Button label={t('consent.withdraw')} tone="secondary" onPress={() => Promise.all(purposes.map((purpose) => recordConsent(purpose, false))).then(() => showToast(t('consent.withdrawn')), failed)} />
    </Page>
  );
}
