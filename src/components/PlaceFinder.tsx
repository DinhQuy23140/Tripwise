import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { apiGet } from '@/lib/api';
import { formatDistance } from '@/lib/format';
import { lastLocated, rankPlaces, restAnchor, type RestFilter, type RestPlace } from '@/lib/restPlaces';
import type { DaySimulation, LocaleCode, Stop, StopKind, TripDay } from '@/lib/types';
import { space } from '@/theme/tokens';

import { Disclosure } from './Disclosure';
import { KIND_ICONS } from './StopRow';
import { Body, Button, Chip, Field, ListRow, Notice, Skeleton, Txt, Wrap } from './ui';

type Point = { lat: number; lng: number };
type PlaceHit = Point & { id: string; name: string; detail: string };
export type SearchKind = 'rest' | 'meal' | 'lodging';
type Photon = {
  features?: {
    properties?: { osm_id?: number; name?: string; street?: string; district?: string; city?: string; state?: string; country?: string };
    geometry?: { coordinates?: [number, number] };
  }[];
};

const PAGE = 8;
const RADII = [2500, 5000, 10000];
const NEARBY: [SearchKind, string][] = [
  ['rest', 'trip.findRest'],
  ['meal', 'trip.findMeal'],
  ['lodging', 'trip.findLodging'],
];

/** Search by name while typing, search nearby, or add an empty stop of a kind. */
export function PlaceFinder({
  day,
  simulation,
  fallback,
  locale,
  interests,
  start,
  onAdd,
}: {
  day: TripDay;
  simulation: DaySimulation | undefined;
  fallback: Point | null;
  locale: LocaleCode;
  interests: string[];
  /** Opens with this nearby search already running. */
  start?: SearchKind;
  onAdd: (kind: StopKind, name: string, point: Point | null, extra?: Partial<Stop>, beforeId?: string) => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [found, setFound] = useState<{ kind: SearchKind; anchor: Point; beforeId?: string; places: RestPlace[] } | null>(null);
  const [filter, setFilter] = useState<RestFilter>({ type: null, wifi: false, parking: false, maxDetourKm: 10 });
  const [radius, setRadius] = useState(RADII[0]);
  const [shown, setShown] = useState(PAGE);
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | 'empty'>('idle');
  const request = useRef<AbortController | null>(null);
  const retry = useRef<() => void>(() => undefined);

  const near = lastLocated(day) ?? fallback;
  const rest = restAnchor(day, simulation);
  const route = day.legs.flatMap((leg) => leg.geometry);

  /** Only the latest request counts; the one before it is cancelled. */
  async function run(action: (signal: AbortSignal) => Promise<number>) {
    request.current?.abort();
    const control = new AbortController();
    request.current = control;
    retry.current = () => void run(action);
    setState('busy');
    try {
      const count = await action(control.signal);
      if (!control.signal.aborted) setState(count ? 'idle' : 'empty');
    } catch {
      if (!control.signal.aborted) setState('failed');
    }
  }

  const searchPlaces = (text: string) =>
    run(async (signal) => {
      const bias = near ? `&lat=${near.lat}&lng=${near.lng}` : '';
      const data = await apiGet<Photon>(`/api/places?q=${encodeURIComponent(text)}&lang=${locale}${bias}`, signal);
      if (signal.aborted) return 0;
      const next = (data.features ?? []).flatMap((feature, index) => {
        const [lng, lat] = feature.geometry?.coordinates ?? [];
        if (lat == null || lng == null) return [];
        const place = feature.properties ?? {};
        const detail = [place.street, place.district, place.city, place.state, place.country].filter(Boolean).join(', ');
        return [{ id: `${place.osm_id ?? 'x'}-${index}`, name: place.name ?? place.street ?? text, detail, lat, lng }];
      });
      setFound(null);
      setHits(next);
      return next.length;
    });

  const searchNearby = (kind: SearchKind, meters = radius) =>
    run(async (signal) => {
      const anchor = kind === 'rest' && rest ? rest.point : near;
      if (!anchor) return 0;
      const data = await apiGet<{ places: RestPlace[] }>(`/api/rest-stops?lat=${anchor.lat}&lng=${anchor.lng}&kind=${kind}&radius=${meters}`, signal);
      if (signal.aborted) return 0;
      setHits([]);
      setFilter((current) => ({ ...current, type: null }));
      setShown(PAGE);
      setFound({ kind, anchor, beforeId: kind === 'rest' ? rest?.beforeId : undefined, places: data.places });
      return data.places.length;
    });

  const latest = useRef({ searchPlaces, searchNearby });
  useEffect(() => {
    latest.current = { searchPlaces, searchNearby };
  });
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
    const timer = setTimeout(() => void latest.current.searchPlaces(text), 300);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    const timer = start ? setTimeout(() => void latest.current.searchNearby(start), 0) : undefined;
    return () => {
      clearTimeout(timer);
      request.current?.abort();
    };
  }, [start]);

  const ranked = found ? rankPlaces(found.places, found.anchor, route, filter, interests) : [];
  const types = [...new Set(found?.places.map((place) => place.type) ?? [])];

  return (
    <>
      <Field
        label={t('trip.searchPlace')}
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          if (!text.trim()) setHits([]);
        }}
        returnKeyType="search"
        onSubmitEditing={() => query.trim() && void searchPlaces(query.trim())}
      />
      {/* These stay above the results, so nothing moves under a finger while an answer arrives. */}
      <View style={{ gap: space.sm }}>
        <Txt size="sm" weight="600">
          {t('place.addByKind')}
        </Txt>
        <Wrap label={t('place.addByKind')}>
          {(['visit', 'meal', 'rest', 'lodging'] as StopKind[]).map((kind) => (
            <Button key={kind} icon={KIND_ICONS[kind]} label={t(`stop.${kind}`)} tone="secondary" onPress={() => onAdd(kind, query.trim() || t(`stop.${kind}`), fallback)} />
          ))}
        </Wrap>
      </View>
      {query.trim() ? null : (
        <View>
          {NEARBY.map(([kind, label], index) => (
            <ListRow key={kind} icon={KIND_ICONS[kind]} title={t(label)} last={index === NEARBY.length - 1} onPress={() => void searchNearby(kind)} />
          ))}
        </View>
      )}
      {hits.length ? (
        <View>
          {hits.map((hit) => (
            <View key={hit.id}>
              <ListRow icon="location-outline" title={hit.name} sub={hit.detail} onPress={() => setPicked(picked === hit.id ? null : hit.id)} />
              {picked === hit.id ? (
                <View style={{ paddingVertical: space.sm }}>
                  <Wrap label={t('place.addAs')}>
                    {(['visit', 'meal', 'lodging'] as const).map((kind) => (
                      <Button key={kind} icon={KIND_ICONS[kind]} label={`+ ${t(`stop.${kind}`)}`} tone="secondary" onPress={() => onAdd(kind, hit.name, hit)} />
                    ))}
                  </Wrap>
                </View>
              ) : null}
            </View>
          ))}
          <Body>{t('place.reference')}</Body>
        </View>
      ) : null}
      {state === 'busy' ? (
        <View accessibilityLabel={t('status.loading')} style={{ gap: space.sm }}>
          <Skeleton height={48} />
          <Skeleton height={48} />
        </View>
      ) : null}
      {state === 'failed' ? (
        <Notice tone="danger" action={<Button icon="refresh" label={t('status.retry')} tone="ghost" onPress={() => retry.current()} />}>
          {t('trip.searchFailed')}
        </Notice>
      ) : null}
      {state === 'empty' ? <Body>{t('place.none')}</Body> : null}
      {rest ? (
        <Notice
          tone="warning"
          action={<Button icon="cafe-outline" label={t('trip.acceptRest')} tone="ghost" onPress={() => onAdd('rest', t('stop.rest'), rest.point, { durationMin: 20 }, rest.beforeId)} />}
        >
          {t('trip.restHint')}
        </Notice>
      ) : null}
      {found ? (
        <View style={{ gap: space.sm }}>
          <Disclosure id="place-filters" title={t('explore.filters')} summary={formatDistance(radius / 1000, locale)}>
            <Wrap label={t('place.radius')}>
              {RADII.map((meters) => (
                <Chip
                  key={meters}
                  label={formatDistance(meters / 1000, locale)}
                  selected={radius === meters}
                  onPress={() => {
                    setRadius(meters);
                    void searchNearby(found.kind, meters);
                  }}
                />
              ))}
            </Wrap>
            <Wrap label={t('explore.filters')}>
              {types.map((type) => (
                <Chip
                  key={type}
                  role="checkbox"
                  label={t(`place.${type}`, { defaultValue: type })}
                  selected={filter.type === type}
                  onPress={() => setFilter({ ...filter, type: filter.type === type ? null : type })}
                />
              ))}
              <Chip role="checkbox" label="Wi-Fi" selected={filter.wifi} onPress={() => setFilter({ ...filter, wifi: !filter.wifi })} />
              <Chip role="checkbox" label={t('place.parking')} selected={filter.parking} onPress={() => setFilter({ ...filter, parking: !filter.parking })} />
            </Wrap>
          </Disclosure>
          {ranked.slice(0, shown).map((place) => {
            const name = place.name || t(`place.${place.type}`, { defaultValue: place.type });
            return (
              <View key={place.id}>
                <ListRow
                  icon={KIND_ICONS[found.kind]}
                  title={name}
                  sub={[formatDistance(place.detourKm, locale), place.stars ? `${place.stars}★` : '', place.openingHours ? `${t('place.hours')}: ${place.openingHours}` : t('place.noHours')]
                    .filter(Boolean)
                    .join(' · ')}
                  onPress={() => setPicked(picked === place.id ? null : place.id)}
                />
                {picked === place.id ? (
                  <View style={{ paddingVertical: space.sm }}>
                    <Wrap>
                      <Button
                        icon="add"
                        label={t('trip.addStop')}
                        onPress={() =>
                          onAdd(
                            found.kind,
                            place.name || t(`stop.${found.kind}`),
                            place,
                            { placeId: place.id, ...(place.phone ? { phone: place.phone } : {}), ...(place.website ? { website: place.website } : {}) },
                            found.beforeId,
                          )
                        }
                      />
                      {place.phone ? <Button icon="call-outline" label={t('stop.call')} tone="secondary" onPress={() => void Linking.openURL(`tel:${place.phone}`)} /> : null}
                      {place.website ? <Button icon="globe-outline" label={t('stop.website')} tone="secondary" onPress={() => void Linking.openURL(place.website!)} /> : null}
                      <Button icon="map-outline" label={t('trip.call')} tone="secondary" onPress={() => void Linking.openURL(`https://www.openstreetmap.org/${place.id}`)} />
                    </Wrap>
                  </View>
                ) : null}
              </View>
            );
          })}
          {ranked.length > shown ? <Button label={t('place.more')} tone="secondary" onPress={() => setShown((value) => value + PAGE)} /> : null}
          {!ranked.length && state === 'idle' ? <Body>{t('place.none')}</Body> : null}
          <Body>{t('place.reference')}</Body>
        </View>
      ) : null}
    </>
  );
}
