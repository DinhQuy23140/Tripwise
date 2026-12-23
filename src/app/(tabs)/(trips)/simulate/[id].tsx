import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CostPanel, CostSummary } from '@/components/CostPanel';
import { Disclosure } from '@/components/Disclosure';
import { FadeInView } from '@/components/FadeInView';
import { MapPanel } from '@/components/MapPanel';
import { Page } from '@/components/Page';
import { SeekBar } from '@/components/SeekBar';
import { KIND_ICONS } from '@/components/StopRow';
import { StreetPhotos } from '@/components/StreetPhotos';
import { WarningList } from '@/components/WarningList';
import { RainOverlay } from '@/components/WeatherOverlay';
import { mapStopsOf, type Vehicle } from '@/components/map-types';
import { Body, Button, Card, Chip, IconButton, ListRow, Notice, StateView, Stats, Txt, Wrap } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { usePalette } from '@/hooks/use-palette';
import { apiGet } from '@/lib/api';
import { coverSource } from '@/lib/covers';
import { formatDate, formatDistance, formatDuration, formatMinutes, formatMoney } from '@/lib/format';
import { feasibilityScore } from '@/lib/itinerary';
import { buildSegments, frameAt, playbackSeconds, type PlaybackSegment } from '@/lib/playback';
import { createTrack, useSampledTrack, useTrack, type Track } from '@/lib/track';
import { measureTrip } from '@/lib/tripMetrics';
import type { LocaleCode, TripDay } from '@/lib/types';
import { listWarnings } from '@/lib/warnings';
import { useAppStore } from '@/store/app-store';
import { radius, space } from '@/theme/tokens';

type Playback = { day: TripDay; segments: PlaybackSegment[]; track: Track<number> };

function useEventLabel() {
  const { t } = useTranslation();
  return (type: string) => (type === 'SLEEP' ? t('event.CHECK_IN') : t(`event.${type}`));
}

/** Follows the animation a few times a second; the rest of the screen stays still. */
function Clock({ day, segments, track, locale, onSeek }: Playback & { locale: LocaleCode; onSeek: (value: number) => void }) {
  const { t } = useTranslation();
  const label = useEventLabel();
  const progress = useSampledTrack(track, 20);
  const { clock, segment } = frameAt(day, segments, progress);
  return (
    <View>
      <Txt weight="700">
        {t('sim.clock')}: {formatMinutes(clock, locale)}
        {segment ? ` · ${label(segment.type)}` : ''}
      </Txt>
      <SeekBar label={t('sim.timeline')} value={progress} text={formatMinutes(clock, locale)} onChange={onSeek} />
    </View>
  );
}

function CurrentStop({ day, segments, track, locale }: Playback & { locale: LocaleCode }) {
  const { t } = useTranslation();
  const id = useTrack(track, (progress) => {
    const { segment } = frameAt(day, segments, progress);
    return segment?.type === 'DRIVE' ? undefined : segment?.stopId;
  });
  const stop = day.stops.find((item) => item.id === id);
  if (!stop) return null;
  return (
    <FadeInView key={stop.id}>
      <Card>
        <ListRow icon={KIND_ICONS[stop.kind]} title={stop.name} sub={`${formatDuration(stop.durationMin, t)} · ${stop.costUnset ? t('stop.noPrice') : stop.costScope === 'person' ? t('cost.each', { amount: formatMoney(stop.cost, locale) }) : formatMoney(stop.cost, locale)}`} last />
        {stop.lat != null && stop.lng != null ? <StreetPhotos lat={stop.lat} lng={stop.lng} name={stop.name} /> : null}
      </Card>
    </FadeInView>
  );
}

function Stage({ day, segments, track, playing, terrain, rain }: Playback & { playing: boolean; terrain: boolean; rain: boolean }) {
  const night = useTrack(track, (progress) => {
    const { clock } = frameAt(day, segments, progress);
    return clock >= 18 * 60 || clock < 6 * 60;
  });
  const [height, setHeight] = useState(0);
  const vehicle = useMemo<Track<Vehicle>>(() => ({ get: () => frameAt(day, segments, track.get()).vehicle, subscribe: track.subscribe }), [day, segments, track]);
  const stops = useMemo(() => mapStopsOf(day.stops), [day]);
  const route = useMemo(() => day.legs.flatMap((leg) => leg.geometry), [day]);
  return (
    <View style={{ flex: 1 }} onLayout={(event) => setHeight(Math.round(event.nativeEvent.layout.height))}>
      <MapPanel stops={stops} route={route} dark={night || undefined} follow={playing} pitch={terrain ? 60 : 45} terrain={terrain} vehicle={vehicle}>
        {rain && height ? <RainOverlay height={height} /> : null}
      </MapPanel>
    </View>
  );
}

export default function SimulateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const label = useEventLabel();
  const { split } = useLayout();
  const { colors } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const trip = useAppStore((state) => state.trips.find((item) => item.id === id) ?? state.publicTrips[id]?.trip ?? Object.values(state.shares).find((item) => item.id === id));
  const destination = useAppStore((state) => state.destinations.find((item) => item.id === trip?.destinationId));
  const activities = useAppStore((state) => state.activities);
  const [track] = useState(() => createTrack(0));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [delay, setDelay] = useState(0);
  const [rain, setRain] = useState(false);
  const [dayIndex, setDayIndex] = useState(0);
  const [terrain, setTerrain] = useState(false);
  const [forecast, setForecast] = useState<number | null>(null);

  const scenario = useMemo(
    () => ({ delayMinutes: delay, rain, peakFactor: trip?.peakFactor ?? 1, bufferMinutes: trip?.bufferMinutes ?? 0 }),
    [delay, rain, trip?.bufferMinutes, trip?.peakFactor],
  );
  const metrics = useMemo(() => (trip ? measureTrip(trip, scenario) : null), [trip, scenario]);
  const day = trip?.days[dayIndex];
  const today = metrics?.result.days[dayIndex];
  const segments = useMemo(() => (today ? buildSegments(today) : []), [today]);
  const seconds = playbackSeconds(segments);

  // The position lives outside React, so a frame never re-renders this screen.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = Math.min(1, track.get() + (Math.max(0, now - last) / 1000 / seconds) * speed);
      last = now;
      track.set(next);
      if (next >= 1) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, seconds, speed, track]);
  useFocusEffect(useCallback(() => () => setPlaying(false), []));

  useEffect(() => {
    const stop = day?.stops.find((item) => item.lat != null && item.lng != null);
    if (!stop) return;
    const control = new AbortController();
    void apiGet<{ daily?: { time?: string[]; precipitation_sum?: number[] } }>(`/api/weather?lat=${stop.lat}&lng=${stop.lng}`, control.signal)
      .then((data) => {
        // The forecast covers about 16 days, so a later trip day has no value.
        const index = data.daily?.time?.indexOf(day?.date ?? '') ?? -1;
        setForecast(index >= 0 ? (data.daily?.precipitation_sum?.[index] ?? null) : null);
      })
      .catch(() => {
        if (!control.signal.aborted) setForecast(null);
      });
    return () => control.abort();
  }, [day]);

  if (!trip || !metrics || !day || !today) {
    return (
      <Page title={t('trip.simulate')} back="/trips">
        <StateView icon="map-outline" title={t('trip.missing')} action={<Button label={t('nav.trips')} onPress={() => router.replace('/trips')} />} />
      </Page>
    );
  }

  const seek = (value: number) => {
    setPlaying(false);
    track.set(value);
  };
  const playback = { day, segments, track };
  const warnings = listWarnings(trip, metrics.result, locale, t);
  const checkout = trip.days[dayIndex - 1]?.stops.findLast((stop) => stop.kind === 'lodging');
  const indoor = activities.filter((activity) => activity.destinationId === trip.destinationId && activity.indoor);

  const stage = (
    <>
      <View style={split ? { flex: 1, minHeight: 0 } : { height: 340, borderRadius: radius.lg, overflow: 'hidden' }}>
        <Stage {...playback} playing={playing} terrain={terrain} rain={rain} />
      </View>
      <View style={{ gap: space.sm, padding: split ? space.lg : 0, backgroundColor: split ? colors.card : undefined }}>
        <Clock {...playback} locale={locale} onSeek={seek} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              icon={playing ? 'pause' : 'play'}
              label={playing ? t('sim.pause') : t('sim.play')}
              disabled={!segments.length}
              onPress={() => {
                if (track.get() >= 1) track.set(0);
                setPlaying(!playing);
              }}
            />
          </View>
          <Button label={`${speed}×`} accessibilityLabel={`${t('sim.speed')} ${speed}×`} tone="secondary" onPress={() => setSpeed((value) => (value === 4 ? 1 : value * 2))} />
          <IconButton icon="play-forward" label={t('sim.seek')} color={colors.accent} background={colors.soft} disabled={!segments.length} onPress={() => track.set(Math.min(1, track.get() + 0.15))} />
        </View>
      </View>
    </>
  );

  return (
    <Page title={t('trip.simulate')} subtitle={trip.title || trip.destinationName} image={coverSource(trip, destination)} back={{ pathname: '/trip/[id]', params: { id: trip.id } }} aside={<View style={{ flex: 1 }}>{stage}</View>}>
      <Body>{t('sim.disclaimer')}</Body>
      {trip.days.length > 1 ? (
        <Wrap label={t('trip.days')}>
          {trip.days.map((item, index) => (
            <Chip
              key={item.id}
              label={[t('trip.dayNumber', { number: index + 1 }), formatDate(item.date, locale)].filter(Boolean).join(' · ')}
              selected={index === dayIndex}
              onPress={() => {
                seek(0);
                setDayIndex(index);
              }}
            />
          ))}
        </Wrap>
      ) : null}
      {split ? null : stage}
      <CurrentStop {...playback} locale={locale} />
      <WarningList warnings={warnings} />
      {rain ? <Notice>{t('sim.rainEffect')}</Notice> : forecast != null && forecast >= 5 ? <Notice tone="warning">{t('sim.rainLikely')}</Notice> : null}
      <Card>
        <CostSummary trip={trip} locale={locale} />
      </Card>
      <View>
        <Disclosure id="sim-assumptions" title={t('sim.assumptions')} summary={[`${t('sim.delay')}: ${formatDuration(delay, t)}`, rain ? t('sim.rain') : ''].filter(Boolean).join(' · ')}>
          <Txt size="sm" weight="600">
            {t('sim.delay')}
          </Txt>
          <Wrap label={t('sim.delay')}>
            {[0, 30, 60, 90, 120, 150, 180].map((minutes) => (
              <Chip key={minutes} label={formatDuration(minutes, t)} selected={minutes === delay} onPress={() => setDelay(minutes)} />
            ))}
          </Wrap>
          <Wrap label={t('sim.assumptions')}>
            <Chip role="checkbox" icon="rainy-outline" label={t('sim.rain')} selected={rain} onPress={() => setRain((value) => !value)} />
            <Chip role="checkbox" icon="triangle-outline" label={t('sim.terrain')} selected={terrain} onPress={() => setTerrain((value) => !value)} />
          </Wrap>
          {forecast != null ? (
            <Body>
              {t('sim.forecast')}: {forecast} mm
            </Body>
          ) : null}
          {rain
            ? indoor.map((activity) => (
                <Body key={activity.id}>
                  {t('sim.alternative')}: {activity.name[locale] || activity.name.vi}
                </Body>
              ))
            : null}
        </Disclosure>
        <Disclosure id="sim-overview" title={t('sim.overview')} summary={`${(today.distanceKm ? formatDistance(today.distanceKm, locale) : t('trip.noDistance'))} · ${formatDuration(today.driveMinutes, t)}`}>
          <Stats
            items={[
              { label: t('compare.distance'), value: (today.distanceKm ? formatDistance(today.distanceKm, locale) : t('trip.noDistance')) },
              { label: t('compare.drive'), value: formatDuration(today.driveMinutes, t) },
              { label: t('sim.visitTime'), value: formatDuration(today.visitMinutes, t) },
              { label: t('sim.nights'), value: String(metrics.nights) },
            ]}
          />
          {trip.days.map((item, index) => (
            <Body key={item.id}>
              {t('sim.feasible')} · {t('trip.dayNumber', { number: index + 1 })}: {item.stops.length ? `${feasibilityScore(metrics.result.days[index]?.warnings.length ?? 0, item.stops.length)}/100` : t('common.unknown')}
            </Body>
          ))}
        </Disclosure>
        <Disclosure id="sim-timeline" title={t('trip.timeline')} summary={t('sim.eventCount', { count: today.events.length })}>
          <View>
            {checkout ? <ListRow icon="bed-outline" title={`${t('event.CHECK_OUT')}: ${checkout.name}`} sub={formatMinutes(checkout.checkoutMinutes ?? day.startMinutes, locale)} /> : null}
            {today.events.map((event, index) => {
              const stop = day.stops.find((item) => item.id === event.stopId);
              const soFar = today.timeline.find((item) => item.stopId === event.stopId)?.costSoFar;
              return (
                <ListRow
                  key={`${event.type}-${index}`}
                  icon={stop ? KIND_ICONS[stop.kind] : 'car-outline'}
                  title={stop ? `${label(event.type)}: ${stop.name}` : label(event.type)}
                  sub={[`${formatMinutes(event.from, locale)} – ${formatMinutes(event.to, locale)}`, soFar != null && metrics.priced ? `${t('cost.soFar')}: ${formatMoney(soFar, locale)}` : ''].filter(Boolean).join(' · ')}
                  last={index === today.events.length - 1}
                />
              );
            })}
          </View>
        </Disclosure>
        <Disclosure id="sim-costs" title={t('cost.details')} summary={t('cost.detailsSummary')}>
          <CostPanel trip={trip} locale={locale} />
        </Disclosure>
      </View>
    </Page>
  );
}
