import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { apiGet } from '@/lib/api';
import { lastLocated, rankPlaces, restAnchor, type RestFilter, type RestPlace } from '@/lib/restPlaces';
import type { DaySimulation, LocaleCode, Stop, StopKind, TripDay } from '@/lib/types';

import { Body, Button, Card, Field } from './ui';

type Point = { lat: number; lng: number };
type PlaceHit = Point & { id: string; name: string; detail: string };
type SearchKind = 'rest' | 'meal' | 'lodging';
type Photon = {
  features?: {
    properties?: { osm_id?: number; name?: string; street?: string; district?: string; city?: string; state?: string; country?: string };
    geometry?: { coordinates?: [number, number] };
  }[];
};

const PAGE = 8;
const RADII = [2500, 5000, 10000];

export function PlaceFinder({
  day,
  simulation,
  fallback,
  locale,
  interests,
  query,
  onQuery,
  onAdd,
}: {
  day: TripDay;
  simulation: DaySimulation | undefined;
  fallback: Point | null;
  locale: LocaleCode;
  interests: string[];
  query: string;
  onQuery: (value: string) => void;
  onAdd: (kind: StopKind, name: string, point: Point | null, extra?: Partial<Stop>, beforeId?: string) => void;
}) {
  const { t } = useTranslation();
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [found, setFound] = useState<{ kind: SearchKind; anchor: Point; beforeId?: string; places: RestPlace[] } | null>(null);
  const [filter, setFilter] = useState<RestFilter>({ type: null, wifi: false, parking: false, maxDetourKm: 10 });
  const [radius, setRadius] = useState(RADII[0]);
  const [shown, setShown] = useState(PAGE);
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | 'empty'>('idle');

  const near = lastLocated(day) ?? fallback;
  const rest = restAnchor(day, simulation);
  const route = day.legs.flatMap((leg) => leg.geometry);

  async function run(action: () => Promise<number>) {
    setState('busy');
    try {
      setState((await action()) ? 'idle' : 'empty');
    } catch {
      setState('failed');
    }
  }

  const searchPlaces = () =>
    run(async () => {
      const bias = near ? `&lat=${near.lat}&lng=${near.lng}` : '';
      const data = await apiGet<Photon>(`/api/places?q=${encodeURIComponent(query)}&lang=${locale}${bias}`);
      const next = (data.features ?? []).flatMap((feature, index) => {
        const [lng, lat] = feature.geometry?.coordinates ?? [];
        if (lat == null || lng == null) return [];
        const place = feature.properties ?? {};
        const detail = [place.street, place.district, place.city, place.state, place.country].filter(Boolean).join(', ');
        return [{ id: `${place.osm_id ?? 'x'}-${index}`, name: place.name ?? place.street ?? query, detail, lat, lng }];
      });
      setHits(next);
      return next.length;
    });

  const searchNearby = (kind: SearchKind, meters = radius) =>
    run(async () => {
      const anchor = kind === 'rest' && rest ? rest.point : near;
      if (!anchor) return 0;
      const data = await apiGet<{ places: RestPlace[] }>(`/api/rest-stops?lat=${anchor.lat}&lng=${anchor.lng}&kind=${kind}&radius=${meters}`);
      setFilter((current) => ({ ...current, type: null }));
      setShown(PAGE);
      setFound({ kind, anchor, beforeId: kind === 'rest' ? rest?.beforeId : undefined, places: data.places });
      return data.places.length;
    });

  const ranked = found ? rankPlaces(found.places, found.anchor, route, filter, interests) : [];
  const types = [...new Set(found?.places.map((place) => place.type) ?? [])];
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;

  return (
    <>
      <Field label={t('trip.searchPlace')} value={query} onChangeText={onQuery} returnKeyType="search" onSubmitEditing={() => query.trim() && void searchPlaces()} />
      <Button label={t('trip.searchPlace')} tone="secondary" disabled={state === 'busy' || !query.trim()} onPress={() => void searchPlaces()} />
      {hits.map((hit) => (
        <Card key={hit.id}>
          <Body>{hit.name}</Body>
          {hit.detail ? <Body>{hit.detail}</Body> : null}
          <View style={row}>
            {(['visit', 'meal', 'lodging'] as const).map((kind) => (
              <Button
                key={kind}
                label={`+ ${t(`stop.${kind}`)}`}
                tone="secondary"
                onPress={() => {
                  onAdd(kind, hit.name, hit);
                  setHits([]);
                }}
              />
            ))}
          </View>
        </Card>
      ))}
      {hits.length ? <Body>{t('place.reference')}</Body> : null}
      <Body>{t('place.addByKind')}</Body>
      <View style={row}>
        {(['visit', 'meal', 'rest', 'lodging'] as StopKind[]).map((kind) => (
          <Button key={kind} label={t(`stop.${kind}`)} tone="secondary" onPress={() => onAdd(kind, query.trim() || t(`stop.${kind}`), fallback)} />
        ))}
      </View>
      {rest ? (
        <Card>
          <Body>{t('trip.restHint')}</Body>
          <Button label={t('trip.acceptRest')} onPress={() => onAdd('rest', t('stop.rest'), rest.point, { durationMin: 20 }, rest.beforeId)} />
        </Card>
      ) : null}
      <View style={row}>
        <Button label={t('trip.findRest')} tone="secondary" disabled={state === 'busy'} onPress={() => void searchNearby('rest')} />
        <Button label={t('trip.findMeal')} tone="secondary" disabled={state === 'busy'} onPress={() => void searchNearby('meal')} />
        <Button label={t('trip.findLodging')} tone="secondary" disabled={state === 'busy'} onPress={() => void searchNearby('lodging')} />
      </View>
      {state === 'busy' ? <Body>{t('status.loading')}</Body> : null}
      {state === 'failed' ? <Body>{t('trip.searchFailed')}</Body> : null}
      {state === 'empty' ? <Body>{t('place.none')}</Body> : null}
      {found ? (
        <>
          <View style={row}>
            {RADII.map((meters) => (
              <Button
                key={meters}
                label={`${meters / 1000} km`}
                tone={radius === meters ? 'primary' : 'secondary'}
                onPress={() => {
                  setRadius(meters);
                  void searchNearby(found.kind, meters);
                }}
              />
            ))}
            {types.map((type) => (
              <Button
                key={type}
                label={t(`place.${type}`, { defaultValue: type })}
                tone={filter.type === type ? 'primary' : 'secondary'}
                onPress={() => setFilter({ ...filter, type: filter.type === type ? null : type })}
              />
            ))}
            <Button label="Wi-Fi" tone={filter.wifi ? 'primary' : 'secondary'} onPress={() => setFilter({ ...filter, wifi: !filter.wifi })} />
            <Button label={t('place.parking')} tone={filter.parking ? 'primary' : 'secondary'} onPress={() => setFilter({ ...filter, parking: !filter.parking })} />
          </View>
          {ranked.slice(0, shown).map((place) => (
            <Card key={place.id}>
              <Body>
                {place.name || t(`place.${place.type}`, { defaultValue: place.type })} · {place.detourKm.toFixed(1)} km{place.stars ? ` · ${place.stars}★` : ''}
              </Body>
              <Body>{place.openingHours ? `${t('place.hours')}: ${place.openingHours}` : t('place.noHours')}</Body>
              <View style={row}>
                <Button
                  label={t('trip.addStop')}
                  onPress={() => {
                    onAdd(
                      found.kind,
                      place.name || t(`stop.${found.kind}`),
                      place,
                      { placeId: place.id, ...(place.phone ? { phone: place.phone } : {}), ...(place.website ? { website: place.website } : {}) },
                      found.beforeId,
                    );
                    setFound(null);
                  }}
                />
                {place.phone ? <Button label={t('stop.call')} tone="secondary" onPress={() => void Linking.openURL(`tel:${place.phone}`)} /> : null}
                {place.website ? <Button label={t('stop.website')} tone="secondary" onPress={() => void Linking.openURL(place.website!)} /> : null}
                <Button label={t('trip.call')} tone="secondary" onPress={() => void Linking.openURL(`https://www.openstreetmap.org/${place.id}`)} />
              </View>
            </Card>
          ))}
          {ranked.length > shown ? <Button label={t('place.more')} tone="secondary" onPress={() => setShown((value) => value + PAGE)} /> : null}
          {!ranked.length ? <Body>{t('place.none')}</Body> : null}
          <Body>{t('place.reference')}</Body>
        </>
      ) : null}
    </>
  );
}
