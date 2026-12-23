import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { localIsoDate, withStartDate } from '@/lib/tripDates';
import { useAppStore } from '@/store/app-store';

export default function SamplesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const itineraries = useAppStore((state) => state.itineraries);
  const saveTrip = useAppStore((state) => state.saveTrip);
  const user = useAppStore((state) => state.user);

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t('sample.title')}</Title>
          {itineraries.map((trip) => (
            <Card key={trip.id}>
              <Body>{trip.title}</Body>
              <Button
                label={t('trip.copy')}
                onPress={() => {
                  const copy = {
                    ...withStartDate(trip, localIsoDate()),
                    id: `trip-${Date.now()}`,
                    ownerId: user?.uid ?? 'guest',
                    memberIds: [user?.uid ?? 'guest'],
                    roles: { [user?.uid ?? 'guest']: 'owner' as const },
                    sourceAuthorName: trip.authorName,
                  };
                  return saveTrip(copy).then(() => router.push(`/trip/${copy.id}`));
                }}
              />
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
