import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppNav } from '@/components/AppNav';
import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { confirm } from '@/lib/confirm';
import { useAppStore } from '@/store/app-store';

export default function TripsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = usePalette();
  const trips = useAppStore((state) => state.trips);
  const syncAccount = useAppStore((state) => state.syncAccount);
  const user = useAppStore((state) => state.user);
  const syncFailed = useAppStore((state) => state.syncFailed);
  const deleteTrip = useAppStore((state) => state.deleteTrip);

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t('nav.trips')}</Title>
          <Button label={t('trip.create')} onPress={() => router.push('/trip/new')} />
          {syncFailed ? (
            <>
              <Body>{t('status.syncFailed')}</Body>
              <Button label={t('status.retry')} tone="secondary" onPress={syncAccount} />
            </>
          ) : null}
          {trips.length > 1 ? <Button label={t('compare.trips')} tone="secondary" onPress={() => router.push('/compare')} /> : null}
          {trips.length === 0 ? <Body>{t('status.empty')}</Body> : null}
          {trips.map((trip) => (
            <Card key={trip.id}>
              <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{trip.title || trip.destinationName}</Text>
              <Body>{trip.startDate}</Body>
              <Button label={t('trip.open')} onPress={() => router.push(`/trip/${trip.id}`)} />
              <Button label={t('trip.simulate')} tone="secondary" onPress={() => router.push(`/simulate/${trip.id}`)} />
              <Button label={t('journal.title')} tone="secondary" onPress={() => router.push({ pathname: '/journal/[id]', params: { id: trip.id } })} />
              <Button label={t('trip.delete')} tone="secondary" onPress={async () => {
                  if (await confirm(t('trip.confirmDelete', { title: trip.title || trip.destinationName }))) await deleteTrip(trip.id).catch(() => useAppStore.setState({ syncFailed: true }));
                }} />
            </Card>
          ))}
          {!user ? <Button label={t('auth.login')} tone="secondary" onPress={() => router.push('/login')} /> : null}
        </ScrollView>
        <AppNav />
      </SafeAreaView>
    </Screen>
  );
}
