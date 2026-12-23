import { useQuery } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppNav } from '@/components/AppNav';
import { InterestPicker } from '@/components/InterestPicker';
import { Body, Button, Card, Field, Screen, Title } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { apiGet } from '@/lib/api';
import { formatMoney, localizedName } from '@/lib/format';
import { recommendDestinations } from '@/lib/recommend';
import { useAppStore } from '@/store/app-store';

type PlaceAnswer = { features?: { geometry?: { coordinates?: [number, number] } }[] };

export default function ExploreScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const destinations = useAppStore((state) => state.destinations);
  const favorites = useAppStore((state) => state.favorites);
  const user = useAppStore((state) => state.user);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const [query, setQuery] = useState('');
  const [budget, setBudget] = useState('3000000');
  const [days, setDays] = useState('2');
  const [partySize, setPartySize] = useState('2');
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  // Until the user edits these two, they follow the profile.
  const [typedHome, setTypedHome] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[] | null>(null);
  const home = typedHome ?? user?.homeBase ?? '';
  const interests = picked ?? user?.interests;
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [settledHome, setSettledHome] = useState(home);
  useEffect(() => {
    const timer = setTimeout(() => setSettledHome(home.trim()), 600);
    return () => clearTimeout(timer);
  }, [home]);
  const place = useQuery({
    queryKey: ['home', settledHome],
    queryFn: async () => {
      const answer = await apiGet<PlaceAnswer>(`/api/places?q=${encodeURIComponent(settledHome)}`);
      const point = answer.features?.[0]?.geometry?.coordinates;
      return point ? { lng: point[0], lat: point[1] } : null;
    },
    enabled: settledHome.length >= 2,
    staleTime: Infinity,
    retry: 1,
  });
  const origin = settledHome.length >= 2 ? (place.data ?? null) : null;

  const results = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return recommendDestinations(destinations, {
      month,
      budget: Number(budget) || 0,
      days: Number(days) || 1,
      interests: interests ?? [],
      partySize: Number(partySize) || 1,
      locale,
      home: origin,
    }).filter((item) => {
      const name = localizedName(item.destination.name, locale).toLowerCase();
      return !keyword || name.includes(keyword) || item.destination.tags.join(' ').includes(keyword);
    });
  }, [budget, days, destinations, interests, locale, month, origin, partySize, query]);

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          <Title>{t('explore.title')}</Title>
          <Body>{t('sim.disclaimer')}</Body>
          <Field label={t('explore.search')} value={query} onChangeText={setQuery} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {(
              [
                [t('trip.budget'), budget, setBudget],
                [t('explore.days'), days, setDays],
                [t('trip.party'), partySize, setPartySize],
              ] as const
            ).map(([label, value, onChange]) => (
              <View key={label} style={{ flexGrow: 1, flexBasis: 130 }}>
                <Field label={label} value={value} onChangeText={onChange} keyboardType="numeric" />
              </View>
            ))}
          </View>
          <Field label={t('profile.home')} value={home} onChangeText={setTypedHome} />
          {settledHome.length >= 2 && (place.isError || place.data === null) ? <Body>{t('explore.homeMissing')}</Body> : null}
          <Button label={`${t('explore.filters')} ${filtersOpen ? '▴' : '▾'}`} tone="secondary" onPress={() => setFiltersOpen((value) => !value)} />
          {filtersOpen ? (
            <>
          <Body>{t('explore.month')}</Body>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
              <Button key={value} label={String(value)} tone={value === month ? 'primary' : 'secondary'} onPress={() => setMonth(value)} />
            ))}
          </ScrollView>
              <InterestPicker value={interests ?? []} onChange={setPicked} />
            </>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button label={t('compare.title')} tone="secondary" onPress={() => router.push('/compare')} />
            <Button label={t('draft.title')} tone="secondary" onPress={() => router.push('/draft')} />
            <Button label={t('library.title')} tone="secondary" onPress={() => router.push('/library')} />
            <Button label={t('sample.title')} tone="secondary" onPress={() => router.push('/samples')} />
          </View>
          {results.map((item) => (
            <Card key={item.destination.id}>
              <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>{localizedName(item.destination.name, locale)}</Text>
              <Body>{localizedName(item.destination.summary, locale)}</Body>
              {item.reasons.length ? (
                <Body>
                  {t('explore.reason')}: {item.reasons.map((reason) => t(`reason.${reason}`)).join(', ')}
                </Body>
              ) : null}
              {item.rainWarning ? <Body>⚠ {t('explore.rain')}</Body> : null}
              {item.peakWarning ? <Body>⚠ {t('explore.peak')}</Body> : null}
              <Body>
                {t('cost.person')}: {formatMoney(item.destination.estimatedCost, locale)}
              </Body>
              {item.distanceKm != null ? <Body>{t('explore.distance', { km: item.distanceKm })}</Body> : null}
              <Body>
                {item.destination.source} · {item.destination.updatedAt}
              </Body>
              <Button
                label={t('explore.add')}
                onPress={() => router.push({ pathname: '/trip/new', params: { destinationId: item.destination.id, partySize, budget, days } })}
              />
              <Button
                label={favorites.includes(item.destination.id) ? t('favorite.remove') : t('favorite.add')}
                tone="secondary"
                onPress={() => toggleFavorite(item.destination.id)}
              />
              <Link href={`/destination/${item.destination.id}`} style={{ color: colors.primary, paddingVertical: 12 }}>
                {t('explore.details')}: {localizedName(item.destination.name, locale)}
              </Link>
            </Card>
          ))}
          {!user ? <Button label={t('auth.login')} onPress={() => router.push('/login')} /> : null}
        </ScrollView>
        <AppNav />
      </SafeAreaView>
    </Screen>
  );
}
