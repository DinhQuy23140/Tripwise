import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Disclosure } from '@/components/Disclosure';
import { FieldRow } from '@/components/FieldRow';
import { InterestPicker } from '@/components/InterestPicker';
import { Page } from '@/components/Page';
import { Body, Button, Card, Chip, Field, IconButton, MoneyField, StateView, Tag, Txt, Wrap, pressStyle } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { usePalette } from '@/hooks/use-palette';
import { apiGet } from '@/lib/api';
import { destinationScene, scenes } from '@/lib/covers';
import { formatMoney, localizedName } from '@/lib/format';
import { recommendDestinations, type Recommendation } from '@/lib/recommend';
import { useAppStore } from '@/store/app-store';
import { onImage, space } from '@/theme/tokens';

type PlaceAnswer = { features?: { geometry?: { coordinates?: [number, number] } }[] };

function useSettled(value: string, wait = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer);
  }, [value, wait]);
  return settled;
}

export default function ExploreScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { wide, medium } = useLayout();
  const locale = useAppStore((state) => state.locale);
  const destinations = useAppStore((state) => state.destinations);
  const user = useAppStore((state) => state.user);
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
  const settledQuery = useSettled(query);
  const settledHome = useSettled(home).trim();

  const place = useQuery({
    queryKey: ['home', settledHome],
    queryFn: async ({ signal }) => {
      const answer = await apiGet<PlaceAnswer>(`/api/places?q=${encodeURIComponent(settledHome)}`, signal);
      const point = answer.features?.[0]?.geometry?.coordinates;
      return point ? { lng: point[0], lat: point[1] } : null;
    },
    enabled: settledHome.length >= 2,
    staleTime: Infinity,
    retry: 1,
  });
  const origin = settledHome.length >= 2 ? (place.data ?? null) : null;

  const results = useMemo(() => {
    const keyword = settledQuery.trim().toLowerCase();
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
  }, [budget, days, destinations, interests, locale, month, origin, partySize, settledQuery]);

  return (
    <Page
      title={t('explore.title')}
      subtitle={t('explore.subtitle')}
      image="hills"
      list={{
        data: results,
        columns: wide ? 3 : medium ? 2 : 1,
        keyExtractor: (item) => item.destination.id,
        renderItem: (item) => <DestinationCard item={item} onAdd={() => router.push({ pathname: '/trip/new', params: { destinationId: item.destination.id, partySize, budget, days } })} />,
        empty: <StateView icon="search" title={t('explore.none')} body={t('explore.noneHint')} action={<Button label={t('explore.clear')} tone="secondary" onPress={() => setQuery('')} />} />,
      }}
      footer={
        <>
          <Body>{t('sim.disclaimer')}</Body>
          {!user ? <Button icon="log-in-outline" label={t('auth.login')} tone="secondary" onPress={() => router.push('/login')} /> : null}
        </>
      }
    >
      <Field label={t('explore.search')} value={query} onChangeText={setQuery} returnKeyType="search" />
      <Disclosure
        id="explore-filters"
        title={t('explore.filters')}
        summary={[t('trip.dayCount', { count: Number(days) || 1 }), t('trip.people', { count: Number(partySize) || 1 }), formatMoney(Number(budget) || 0, locale), t('explore.monthShort', { month })].join(' · ')}
      >
        <FieldRow>
          <MoneyField label={t('trip.budget')} value={budget} onChangeText={setBudget} next />
          <Field label={t('explore.days')} value={days} onChangeText={setDays} keyboardType="number-pad" next />
          <Field label={t('trip.party')} value={partySize} onChangeText={setPartySize} keyboardType="number-pad" next />
        </FieldRow>
        <Field label={t('profile.home')} value={home} onChangeText={setTypedHome} error={settledHome.length >= 2 && (place.isError || place.data === null) ? t('explore.homeMissing') : undefined} />
        <Txt size="sm" weight="600">
          {t('explore.month')}
        </Txt>
        <Wrap label={t('explore.month')}>
          {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
            <Chip key={value} label={String(value)} accessibilityLabel={t('explore.monthShort', { month: value })} selected={value === month} onPress={() => setMonth(value)} />
          ))}
        </Wrap>
        <InterestPicker value={interests ?? []} onChange={setPicked} />
      </Disclosure>
      <Wrap label={t('explore.tools')}>
        <Button icon="color-wand-outline" label={t('draft.title')} tone="secondary" onPress={() => router.push('/draft')} />
        <Button icon="document-text-outline" label={t('sample.title')} tone="secondary" onPress={() => router.push('/samples')} />
        <Button icon="git-compare-outline" label={t('compare.short')} tone="secondary" onPress={() => router.push('/compare')} />
        <Button icon="library-outline" label={t('library.short')} tone="secondary" onPress={() => router.push('/library')} />
      </Wrap>
    </Page>
  );
}

function DestinationCard({ item, onAdd }: { item: Recommendation; onAdd: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const { destination } = item;
  const favorite = useAppStore((state) => state.favorites.includes(destination.id));
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const name = localizedName(destination.name, locale);
  return (
    <Card style={{ padding: 0, gap: 0 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('explore.details')}: ${name}`}
        onPress={() => router.push({ pathname: '/destination/[id]', params: { id: destination.id } })}
        style={({ pressed }) => pressStyle(pressed)}
      >
        <Image source={scenes[destinationScene(destination)]} style={{ width: '100%', aspectRatio: 16 / 9 }} contentFit="cover" recyclingKey={destination.id} aria-hidden />
        <View style={{ padding: space.lg, paddingBottom: space.md, gap: space.xs }}>
          <Txt size="lg" weight="700">
            {name}
          </Txt>
          <Body lines={2}>{localizedName(destination.summary, locale)}</Body>
          <Txt weight="600">{destination.estimatedCost > 0 ? t('cost.each', { amount: formatMoney(destination.estimatedCost, locale) }) : t('trip.noCost')}</Txt>
          {item.reasons.length ? (
            <Body>
              {t('explore.reason')}: {item.reasons.map((reason) => t(`reason.${reason}`)).join(', ')}
            </Body>
          ) : null}
          {item.distanceKm != null ? <Body>{t('explore.distance', { km: item.distanceKm })}</Body> : null}
          {item.rainWarning ? <Tag label={t('explore.rain')} tone="warning" icon="rainy-outline" /> : item.peakWarning ? <Tag label={t('explore.peak')} tone="warning" icon="people-outline" /> : null}
          <Txt size="xs" color={colors.muted}>
            {t('common.source')}: {destination.source} · {destination.updatedAt}
          </Txt>
        </View>
      </Pressable>
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.lg }}>
        <Button icon="add" label={t('explore.add')} onPress={onAdd} />
      </View>
      <View style={{ position: 'absolute', top: space.sm, right: space.sm }}>
        <IconButton
          icon={favorite ? 'heart' : 'heart-outline'}
          label={`${favorite ? t('favorite.remove') : t('favorite.add')}: ${name}`}
          color={onImage.text}
          background={onImage.button}
          size={44}
          onPress={() => void toggleFavorite(destination.id)}
        />
      </View>
    </Card>
  );
}
