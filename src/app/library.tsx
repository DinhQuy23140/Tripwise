import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, Card, Field, Screen, Skeleton, Title } from '@/components/ui';
import { summarizeCosts } from '@/lib/costs';
import { PUBLIC_LIBRARY_ENABLED } from '@/lib/flags';
import { formatMoney } from '@/lib/format';
import { filterLibrary, toPublication } from '@/lib/library';
import { loadPublicTrips } from '@/services/community';
import { firebaseEnabled } from '@/services/firebase';
import { useAppStore } from '@/store/app-store';

/** Without Firebase the library shows what was published on this device. */
async function loadPosts() {
  if (firebaseEnabled) return loadPublicTrips();
  return useAppStore.getState().trips.filter((trip) => trip.visibility === 'public').map(toPublication);
}

export default function LibraryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore((state) => state.locale);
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
    () => filterLibrary(posts.data ?? [], { query, maxDays: Number(maxDays) || 0, maxBudget: Number(maxBudget) || 0, blocked }).filter(
        (item) => !onlyFavorites || favorites.includes(item.id),
      ),
    [posts.data, query, maxDays, maxBudget, blocked, onlyFavorites, favorites],
  );

  if (!PUBLIC_LIBRARY_ENABLED) {
    return (
      <Screen>
        <SafeAreaView style={{ flex: 1, padding: 16, gap: 12 }}>
          <Title>{t('library.title')}</Title>
          <Body>{t('library.gated')}</Body>
        </SafeAreaView>
      </Screen>
    );
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
          <Title>{t('library.title')}</Title>
          <Body>{t('sim.disclaimer')}</Body>
          <Field label={t('library.search')} value={query} onChangeText={setQuery} />
          <Field label={t('library.maxDays')} value={maxDays} onChangeText={setMaxDays} keyboardType="numeric" />
          <Field label={t('library.maxBudget')} value={maxBudget} onChangeText={setMaxBudget} keyboardType="numeric" />
          <Button label={t('library.favorites')} tone={onlyFavorites ? 'primary' : 'secondary'} onPress={() => setOnlyFavorites((value) => !value)} />
          {posts.isPending ? <Skeleton height={150} /> : null}
          {posts.isError ? <Button label={t('status.retry')} onPress={() => posts.refetch()} /> : null}
          {posts.isSuccess && !visible.length ? <Body>{t('status.empty')}</Body> : null}
          {visible.map((item) => (
            <Card key={item.id}>
              <Title>{item.trip.title || item.trip.destinationName}</Title>
              <Body>{item.trip.sourceAuthorName ?? item.authorName}</Body>
              <Body>
                {t('explore.days')}: {item.trip.days.length} · {formatMoney(summarizeCosts(item.trip).total, locale)}
              </Body>
              <Button label={t('trip.open')} onPress={() => router.push(`/share/${item.id}`)} />
              {item.ownerId !== user?.uid ? <Button label={t('review.block')} tone="secondary" onPress={() => blockUser(item.ownerId)} /> : null}
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
