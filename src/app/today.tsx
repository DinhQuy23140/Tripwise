import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppNav } from '@/components/AppNav';
import { Body, Button, Card, Field, Screen, Title } from '@/components/ui';
import { formatMinutes } from '@/lib/format';
import { simulate } from '@/lib/simulate';
import { localIsoDate, pickCurrentDay } from '@/lib/tripDates';
import { useAppStore } from '@/store/app-store';

export default function TodayScreen() {
  const { t } = useTranslation();
  const locale = useAppStore((state) => state.locale);
  const trips = useAppStore((state) => state.trips);
  const saveTrip = useAppStore((state) => state.saveTrip);
  const current = pickCurrentDay(trips, localIsoDate());
  const trip = current?.trip;
  const dayIndex = current?.dayIndex ?? 0;
  const day = trip?.days[dayIndex];
  const [item, setItem] = useState('');
  const next = day?.stops.find((stop) => !stop.arrived && !stop.skipped);
  const timeline = day ? simulate(day, day.legs, { delayMinutes: 0, rain: false, peakFactor: trip?.peakFactor ?? 1, bufferMinutes: trip?.bufferMinutes ?? 0 }).timeline : [];

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Title>{t('today.title')}</Title>
          {!trip || !next || !day ? <Body>{t('status.empty')}</Body> : null}
          {trip && next && day ? (
            <Card>
              <Body>
                {trip.title || trip.destinationName} · {day.date}
              </Body>
              <Body>{next.name}</Body>
              <Body>{formatMinutes(timeline.find((item) => item.stopId === next.id)?.arrive ?? day.startMinutes, locale)}</Body>
              <Button
                label={t('today.arrived')}
                onPress={() => {
                  const days = trip.days.map((entry, index) =>
                    index === dayIndex
                      ? { ...entry, stops: entry.stops.map((stop) => (stop.id === next.id ? { ...stop, arrived: true, ...(day.date === localIsoDate() ? { actualArrive: new Date().getHours() * 60 + new Date().getMinutes() } : {}) } : stop)) }
                      : entry,
                  );
                  void saveTrip({ ...trip, days });
                }}
              />
              <Button
                label={t('today.skip')}
                tone="secondary"
                onPress={() => {
                  const days = trip.days.map((entry, index) =>
                    index === dayIndex
                      ? { ...entry, stops: entry.stops.map((stop) => (stop.id === next.id ? { ...stop, skipped: true } : stop)) }
                      : entry,
                  );
                  void saveTrip({ ...trip, days });
                }}
              />
            </Card>
          ) : null}
          {day && next
            ? day.stops
                .filter((stop) => !stop.arrived && !stop.skipped && stop.id !== next.id)
                .map((stop) => (
                  <Body key={stop.id}>
                    {formatMinutes(timeline.find((entry) => entry.stopId === stop.id)?.arrive ?? day.startMinutes, locale)} · {stop.name}
                  </Body>
                ))
            : null}
          {trip ? (
            <>
              <Title>{t('today.packing')}</Title>
              {trip.packing.map((name) => {
                const done = trip.packed?.includes(name) ?? false;
                return (
                  <Button
                    key={name}
                    label={`${done ? '☑' : '☐'} ${name}`}
                    tone="secondary"
                    onPress={() => void saveTrip({ ...trip, packed: done ? trip.packed?.filter((entry) => entry !== name) : [...(trip.packed ?? []), name] })}
                  />
                );
              })}
              <Field label={t('today.packingItem')} value={item} onChangeText={setItem} />
              <Button
                label={t('today.packingAdd')}
                tone="secondary"
                disabled={!item.trim() || trip.packing.includes(item.trim())}
                onPress={() => {
                  void saveTrip({ ...trip, packing: [...trip.packing, item.trim()] });
                  setItem('');
                }}
              />
            </>
          ) : null}
        </ScrollView>
        <AppNav />
      </SafeAreaView>
    </Screen>
  );
}
