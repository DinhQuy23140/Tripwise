import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Page } from '@/components/Page';
import { ActionMenu } from '@/components/Sheet';
import { showToast } from '@/components/Toast';
import { TripCard } from '@/components/TripCard';
import { Button, Notice, StateView } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { confirm } from '@/lib/confirm';
import { sortTrips } from '@/lib/tripMetrics';
import type { Trip } from '@/lib/types';
import { useAppStore } from '@/store/app-store';

export default function TripsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { wide, medium } = useLayout();
  const trips = useAppStore((state) => state.trips);
  const syncAccount = useAppStore((state) => state.syncAccount);
  const user = useAppStore((state) => state.user);
  const syncFailed = useAppStore((state) => state.syncFailed);
  const deleteTrip = useAppStore((state) => state.deleteTrip);
  const [menu, setMenu] = useState<Trip | null>(null);
  const sorted = useMemo(() => sortTrips(trips), [trips]);
  const create = <Button icon="add" label={t('trip.create')} onPress={() => router.push('/trip/new')} />;

  async function remove(trip: Trip) {
    if (!(await confirm(t('trip.confirmDelete', { title: trip.title || trip.destinationName })))) return;
    await deleteTrip(trip.id).then(
      () => showToast(t('trip.deleted')),
      () => showToast(t('trip.deleteFailed'), { failed: true }),
    );
  }

  const id = menu?.id ?? '';
  return (
    <>
      <Page
        title={t('nav.trips')}
        subtitle={trips.length ? t('trip.count', { count: trips.length }) : undefined}
        image="road"
        action={trips.length ? create : undefined}
        list={{
          data: sorted,
          columns: wide ? 3 : medium ? 2 : 1,
          keyExtractor: (trip) => trip.id,
          renderItem: (trip) => <TripCard trip={trip} onPress={() => router.push(`/trip/${trip.id}`)} onMenu={() => setMenu(trip)} />,
          empty: <StateView icon="briefcase-outline" title={t('trip.none')} body={t('trip.noneHint')} action={create} />,
        }}
        footer={
          <>
            {trips.length > 1 ? <Button icon="git-compare-outline" label={t('compare.trips')} tone="secondary" onPress={() => router.push('/compare')} /> : null}
            {!user ? <Button icon="log-in-outline" label={t('auth.login')} tone="secondary" onPress={() => router.push('/login')} /> : null}
          </>
        }
      >
        {syncFailed ? (
          <Notice tone="warning" action={<Button icon="refresh" label={t('status.retry')} tone="ghost" onPress={syncAccount} />}>
            {t('status.syncFailed')}
          </Notice>
        ) : null}
      </Page>
      <ActionMenu
        open={Boolean(menu)}
        title={menu?.title || menu?.destinationName || ''}
        onClose={() => setMenu(null)}
        actions={[
          { icon: 'play', label: t('trip.simulate'), onPress: () => router.push(`/simulate/${id}`) },
          { icon: 'people-outline', label: t('group.title'), onPress: () => router.push({ pathname: '/group/[id]', params: { id } }) },
          { icon: 'book-outline', label: t('journal.title'), onPress: () => router.push({ pathname: '/journal/[id]', params: { id } }) },
          { icon: 'trash-outline', label: t('trip.delete'), danger: true, onPress: () => (menu ? remove(menu) : undefined) },
        ]}
      />
    </>
  );
}
