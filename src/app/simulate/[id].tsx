import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CostPanel } from '@/components/CostPanel';
import { FadeInView } from '@/components/FadeInView';
import { SeekBar } from '@/components/SeekBar';
import { STOP_ICONS } from '@/components/StopCard';
import { StreetPhotos } from '@/components/StreetPhotos';
import TripMap from '@/components/TripMap';
import { RainOverlay } from '@/components/WeatherOverlay';
import { Body, Button, Card, Screen, Title } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { apiGet } from '@/lib/api';
import { formatMinutes, formatMoney } from '@/lib/format';
import { feasibilityScore } from '@/lib/itinerary';
import { buildSegments, frameAt, playbackSeconds } from '@/lib/playback';
import { simulateTrip } from '@/lib/simulate';
import { useAppStore } from '@/store/app-store';

export default function SimulateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { colors } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const trip = useAppStore((state) => state.trips.find((item) => item.id === id) ?? state.publicTrips[id]?.trip ?? Object.values(state.shares).find((item) => item.id === id));
  const activities = useAppStore((state) => state.activities);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [delay, setDelay] = useState(0);
  const [rain, setRain] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dayIndex, setDayIndex] = useState(0);
  const [terrain, setTerrain] = useState(false);
  const [forecast, setForecast] = useState<number | null>(null);

  const scenario = useMemo(
    () => ({ delayMinutes: delay, rain, peakFactor: trip?.peakFactor ?? 1, bufferMinutes: trip?.bufferMinutes ?? 0 }),
    [delay, rain, trip?.bufferMinutes, trip?.peakFactor],
  );
  const result = useMemo(
    () => (trip ? simulateTrip(trip.days, scenario, trip.budget, trip.partySize) : null),
    [trip, scenario],
  );
  const day = trip?.days[dayIndex];
  const events = result?.days[dayIndex]?.events ?? [];
  const route = day?.legs.flatMap((leg) => leg.geometry) ?? [];

  const segments = useMemo(() => (result?.days[dayIndex] ? buildSegments(result.days[dayIndex]) : []), [result, dayIndex]);
  const seconds = playbackSeconds(segments);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const step = ((now - last) / 1000 / seconds) * speed;
      last = now;
      setProgress((value) => Math.min(1, value + step));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, seconds, speed]);

  const finished = progress >= 1;
  if (finished && playing) setPlaying(false);

  useEffect(() => {
    const stop = day?.stops.find((item) => item.lat != null && item.lng != null);
    if (!stop?.lat || !stop.lng) return;
    let active = true;
    void apiGet<{ daily?: { time?: string[]; precipitation_sum?: number[] } }>(`/api/weather?lat=${stop.lat}&lng=${stop.lng}`)
      .then((data) => {
        // The forecast covers about 16 days, so a later trip day has no value.
        const index = data.daily?.time?.indexOf(day?.date ?? '') ?? -1;
        if (active) setForecast(index >= 0 ? (data.daily?.precipitation_sum?.[index] ?? null) : null);
      })
      .catch(() => active && setForecast(null));
    return () => {
      active = false;
    };
  }, [day]);

  if (!trip || !result || !day) {
    return (
      <Screen>
        <Body>{t('status.empty')}</Body>
      </Screen>
    );
  }

  const { clock, segment, vehicle } = frameAt(day, segments, progress);
  const night = clock >= 18 * 60 || clock < 6 * 60;
  const activeStop = segment?.type === 'DRIVE' ? undefined : day.stops.find((stop) => stop.id === segment?.stopId);
  const today = result.days[dayIndex];
  const eventLabel = (event: { type: string; stopId?: string }) => (event.type === 'SLEEP' ? t('event.CHECK_IN') : t(`event.${event.type}`));
  const checkout = trip.days[dayIndex - 1]?.stops.findLast((stop) => stop.kind === 'lodging');
  const indoor = activities.filter((activity) => activity.destinationId === trip.destinationId && activity.indoor);
  const nights = trip.days.filter((item) => item.stops.some((stop) => stop.kind === 'lodging')).length;

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t('trip.simulate')}</Title>
          <Body>{t('sim.disclaimer')}</Body>
          <View style={{ height: 280, borderRadius: 16, overflow: 'hidden', backgroundColor: night ? '#0E1A18' : colors.surfaceSecondary }}>
            <TripMap
              stops={day.stops
                .filter((stop) => stop.lat != null && stop.lng != null)
                .map((stop) => ({ id: stop.id, lat: stop.lat as number, lng: stop.lng as number, name: stop.name }))}
              route={route}
              dark={night}
              follow={playing}
              pitch={terrain ? 60 : 45}
              terrain={terrain}
              vehicle={vehicle}
            />
            {rain ? <RainOverlay height={280} /> : null}
          </View>
          {rain ? <Body>{t('sim.rainEffect')}</Body> : null}
          <Body>
            {t('sim.clock')}: {formatMinutes(clock, locale)} · {segment ? eventLabel(segment) : ''}
          </Body>
          <SeekBar
            label={t('sim.timeline')}
            value={progress}
            text={formatMinutes(clock, locale)}
            onChange={(value) => {
              setPlaying(false);
              setProgress(value);
            }}
          />
          {activeStop ? (
            <FadeInView key={activeStop.id}>
              <Card>
              <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{STOP_ICONS[activeStop.kind]} {activeStop.name}</Text>
              <Body>
                {t('sim.minutes', { count: activeStop.durationMin })} · {formatMoney(activeStop.cost, locale)}
              </Body>
              {activeStop.lat != null && activeStop.lng != null ? <StreetPhotos lat={activeStop.lat} lng={activeStop.lng} name={activeStop.name} /> : null}
              </Card>
            </FadeInView>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button label={playing ? t('sim.pause') : t('sim.play')} onPress={() => {
                if (finished) setProgress(0);
                setPlaying(!playing);
              }} />
            <Button label={`${t('sim.speed')} ${speed}x`} tone="secondary" onPress={() => setSpeed((value) => (value === 4 ? 1 : value * 2))} />
            <Button label={t('sim.seek')} tone="secondary" onPress={() => setProgress((value) => Math.min(1, value + 0.15))} />
            <Button label={`${t('sim.delay')}: ${t('sim.minutes', { count: delay })}`} tone="secondary" onPress={() => setDelay((value) => (value >= 180 ? 0 : value + 30))} />
            <Button label={t('sim.rain')} tone={rain ? 'primary' : 'secondary'} onPress={() => setRain((value) => !value)} />
            <Button label={t('sim.terrain')} tone={terrain ? 'primary' : 'secondary'} onPress={() => setTerrain((value) => !value)} />
          </View>
          {forecast != null ? <Body>{t('sim.forecast')}: {forecast} mm</Body> : null}
          {forecast != null && forecast >= 5 && !rain ? <Body>{t('sim.rainLikely')}</Body> : null}
          {rain
            ? indoor.map((activity) => (
                <Body key={activity.id}>
                  {t('sim.alternative')}: {activity.name[locale] || activity.name.vi}
                </Body>
              ))
            : null}
          <Card>
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{t('sim.overview')}</Text>
            <Body>
              {t('compare.distance')}: {today?.distanceKm.toFixed(1)} km
            </Body>
            <Body>
              {t('compare.drive')}: {t('sim.minutes', { count: today?.driveMinutes ?? 0 })}
            </Body>
            <Body>
              {t('sim.visitTime')}: {t('sim.minutes', { count: today?.visitMinutes ?? 0 })}
            </Body>
            <Body>
              {t('sim.nights')}: {nights}
            </Body>
            {trip.days.map((item, index) => (
              <Body key={item.id}>
                {t('sim.feasible')} {item.date || index + 1}: {feasibilityScore(result.days[index]?.warnings.length ?? 0, item.stops.length)}/100
              </Body>
            ))}
          </Card>
          <CostPanel trip={trip} locale={locale} />
          {trip.days.map((item, index) => (
            <Button key={item.id} label={item.date || `${t('sim.day')} ${index + 1}`} tone={index === dayIndex ? 'primary' : 'secondary'} onPress={() => {
                setDayIndex(index);
                setProgress(0);
              }} />
          ))}
          {result.warnings.map((warning, index) => (
            <FadeInView key={`${warning.type}-${index}`}>
              <Text style={{ color: colors.warning }}>⚠ {t(`warn.${warning.type}`)}</Text>
            </FadeInView>
          ))}
          {checkout ? (
            <Body>
              {t('event.CHECK_OUT')}: {checkout.name} · {formatMinutes(checkout.checkoutMinutes ?? day.startMinutes, locale)}
            </Body>
          ) : null}
          {events.map((event, index) => (
            <Body key={`${event.type}-${index}`}>
              {eventLabel(event)} · {formatMinutes(event.from, locale)} – {formatMinutes(event.to, locale)}
            </Body>
          ))}
          {result.days[dayIndex]?.timeline.map((item) => {
            const stop = day.stops.find((entry) => entry.id === item.stopId);
            return (
              <Card key={item.stopId}>
                <Text style={{ color: colors.textPrimary }}>{stop?.name}</Text>
                <Body>
                  {formatMinutes(item.arrive, locale)} – {formatMinutes(item.leave, locale)} · {formatMoney(item.costSoFar, locale)}
                </Body>
              </Card>
            );
          })}
          <Body>{t('map.attribution')}</Body>
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
