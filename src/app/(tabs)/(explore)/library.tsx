import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Disclosure } from '@/components/Disclosure';
import { FieldRow } from '@/components/FieldRow';
import { Page } from '@/components/Page';
import { TripCard } from '@/components/TripCard';
import { Body, Button, Chip, Field, MoneyField, Skeleton, StateView } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { PUBLIC_LIBRARY_ENABLED } from '@/lib/flags';
import { filterLibrary, toPublication } from '@/lib/library';
import { loadPublicTrips } from '@/services/community';
import { firebaseEnabled } from '@/services/firebase';
import { useAppStore } from '@/store/app-store';
import { space } from '@/theme/tokens';

/** Without Firebase the library shows what was published on this device. */
async function loadPosts() {
  if (firebaseEnabled) return loadPublicTrips();
  return useAppStore.getState().trips.filter((trip) => trip.visibility === 'public').map(toPublication);
}

export default function LibraryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { wide, medium } = useLayout();
  const user = useAppStore((state) => state.user);
  const blocked = useAppStore((state) => state.blocked);
  const blockUser = useAppStore((state) => state.blockUser);
  const favorites = useAppStore((state) => state.favorites);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [query, setQuery] = useState('');
  const [maxDays, setMaxDays] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const posts = useQuery({ queryKey: ['public-trips'], queryFn: loadPosts, enabled: PUBLIC_LIBRARY_ENABLED });
  const visible = useMemo(
    () => filterLibrary(posts.data ?? [], { query, maxDays: Number(maxDays) || 0, maxBudget: Number(maxBudget) || 0, blocked }).filter((item) => !onlyFavorites || favorites.includes(item.id)),
    [posts.data, query, maxDays, maxBudget, blocked, onlyFavorites, favorites],
  );

  if (!PUBLIC_LIBRARY_ENABLED) {
    return (
      <Page title={t('library.title')} image="town" back="/">
        <StateView icon="lock-closed-outline" title={t('library.gated')} action={<Button label={t('sample.title')} tone="secondary" onPress={() => router.push('/samples')} />} />
      </Page>
    );
  }

  return (
    <Page
      title={t('library.title')}
      image="town"
      back="/"
      list={{
        data: visible,
        columns: wide ? 3 : medium ? 2 : 1,
        keyExtractor: (item) => item.id,
        renderItem: (item) => (
          <View style={{ gap: space.sm }}>
            <TripCard trip={item.trip} onPress={() => router.push(`/share/${item.id}`)} />
            <Body>{item.trip.sourceAuthorName ?? item.authorName}</Body>
            {item.ownerId !== user?.uid ? <Button icon="ban-outline" label={t('review.block')} tone="ghost" onPress={() => blockUser(item.ownerId)} /> : null}
          </View>
        ),
        empty: posts.isPending ? (
          <View style={{ padding: space.lg }}>
            <Skeleton height={220} />
          </View>
        ) : posts.isError ? (
          <StateView icon="alert-circle-outline" title={t('status.failed')} action={<Button icon="refresh" label={t('status.retry')} onPress={() => posts.refetch()} />} />
        ) : (
          <StateView icon="library-outline" title={t('status.empty')} />
        ),
      }}
      footer={<Body>{t('sim.disclaimer')}</Body>}
    >
      <Field label={t('library.search')} value={query} onChangeText={setQuery} returnKeyType="search" />
      <Disclosure id="library-filters" title={t('explore.filters')}>
        <FieldRow>
          <Field label={t('library.maxDays')} value={maxDays} onChangeText={setMaxDays} keyboardType="number-pad" next />
          <MoneyField label={t('library.maxBudget')} value={maxBudget} onChangeText={setMaxBudget} />
        </FieldRow>
        <View style={{ flexDirection: 'row' }}>
          <Chip role="checkbox" icon="heart-outline" label={t('library.favorites')} selected={onlyFavorites} onPress={() => setOnlyFavorites((value) => !value)} />
        </View>
      </Disclosure>
    </Page>
  );
}
