import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Disclosure } from '@/components/Disclosure';
import { FieldRow } from '@/components/FieldRow';
import { Icon } from '@/components/Icon';
import { Page } from '@/components/Page';
import { KIND_ICONS } from '@/components/StopRow';
import { showToast } from '@/components/Toast';
import { WarningList } from '@/components/WarningList';
import { Button, Card, Field, ListRow, Notice, StateView, Title, Txt } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { coverSource } from '@/lib/covers';
import { formatDate, formatMinutes } from '@/lib/format';
import { localIsoDate, pickCurrentDay } from '@/lib/tripDates';
import { tripMetrics } from '@/lib/tripMetrics';
import type { Stop } from '@/lib/types';
import { listWarnings } from '@/lib/warnings';
import { useAppStore } from '@/store/app-store';
import { space } from '@/theme/tokens';

export default function TodayScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const trips = useAppStore((state) => state.trips);
  const saveTrip = useAppStore((state) => state.saveTrip);
  const current = pickCurrentDay(trips, localIsoDate());
  const trip = current?.trip;
  const dayIndex = current?.dayIndex ?? 0;
  const day = trip?.days[dayIndex];
  const destination = useAppStore((state) => state.destinations.find((item) => item.id === trip?.destinationId));
  const [item, setItem] = useState('');

  if (!trip || !day) {
    return (
      <Page title={t('today.title')} image="lake">
        <StateView icon="calendar-outline" title={t('today.none')} body={t('today.noneHint')} action={<Button icon="add" label={t('trip.create')} onPress={() => router.push('/trip/new')} />} />
      </Page>
    );
  }

  const { result } = tripMetrics(trip);
  const plan = result.days[dayIndex];
  const waiting = day.stops.filter((stop) => !stop.arrived && !stop.skipped);
  const finished = day.stops.filter((stop) => stop.arrived || stop.skipped);
  const [next, ...later] = waiting;
  const warnings = listWarnings(trip, result, locale, t).filter((warning) => waiting.some((stop) => stop.id === warning.stopId));
  const arrival = (stop: Stop) => plan?.timeline.find((entry) => entry.stopId === stop.id)?.arrive ?? day.startMinutes;
  // The drive into the next stop is the event right before it.
  const at = next ? (plan?.events.findIndex((event) => event.stopId === next.id) ?? -1) : -1;
  const before = at > 0 ? plan?.events[at - 1] : undefined;
  const drive = before?.type === 'DRIVE' ? before : undefined;
  const isToday = day.date === localIsoDate();
  const packed = trip.packing.filter((name) => trip.packed?.includes(name)).length;

  function mark(stop: Stop, patch: Partial<Stop>, text: string) {
    if (!trip) return;
    const days = trip.days.map((entry, index) => (index === dayIndex ? { ...entry, stops: entry.stops.map((value) => (value.id === stop.id ? { ...value, ...patch } : value)) } : entry));
    void saveTrip({ ...trip, days });
    showToast(text, { action: { label: t('trip.undo'), onPress: () => void saveTrip(trip) } });
  }

  return (
    <Page title={t('today.title')} subtitle={`${trip.title || trip.destinationName} · ${formatDate(day.date, locale)}`} image={coverSource(trip, destination)}>
      {isToday ? null : <Notice>{t('today.otherDay', { date: formatDate(day.date, locale, 'long') })}</Notice>}
      {next ? (
        <Card>
          <Txt size="sm" weight="600" color={colors.accent}>
            {t('today.next')}
          </Txt>
          <Txt size="xl" weight="700">
            {next.name}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="time-outline" size={20} />
            <Txt weight="600" style={{ flex: 1 }}>
              {drive ? t('today.leaveAt', { leave: formatMinutes(drive.from, locale), arrive: formatMinutes(arrival(next), locale) }) : t('today.arriveAt', { arrive: formatMinutes(arrival(next), locale) })}
            </Txt>
          </View>
          <FieldRow>
            <Button
              icon="checkmark"
              label={t('today.arrived')}
              onPress={() => {
                const now = new Date();
                mark(next, { arrived: true, ...(isToday ? { actualArrive: now.getHours() * 60 + now.getMinutes() } : {}) }, t('today.markedArrived', { name: next.name }));
              }}
            />
            <Button label={t('today.skip')} tone="secondary" onPress={() => mark(next, { skipped: true }, t('today.markedSkipped', { name: next.name }))} />
          </FieldRow>
        </Card>
      ) : (
        <StateView
          icon={day.stops.length ? 'checkmark-circle-outline' : 'location-outline'}
          title={t(day.stops.length ? 'today.done' : 'trip.dayEmpty')}
          action={<Button label={t('trip.open')} tone="secondary" onPress={() => router.push(`/trip/${trip.id}`)} />}
        />
      )}
      <WarningList warnings={warnings} />
      {later.length ? (
        <View>
          <Title>{t('today.later')}</Title>
          {later.map((stop, index) => (
            <ListRow key={stop.id} icon={KIND_ICONS[stop.kind]} title={stop.name} sub={`${formatMinutes(arrival(stop), locale)} · ${t(`stop.${stop.kind}`)}`} last={index === later.length - 1} />
          ))}
        </View>
      ) : null}
      <View>
        {finished.length ? (
          <Disclosure id="today-finished" title={t('today.finished')} summary={t('today.progress', { done: finished.length, total: day.stops.length })}>
            <View>
              {finished.map((stop, index) => (
                <ListRow key={stop.id} icon={KIND_ICONS[stop.kind]} title={stop.name} sub={stop.skipped ? t('today.skip') : t('today.arrived')} last={index === finished.length - 1} />
              ))}
            </View>
          </Disclosure>
        ) : null}
        <Disclosure id="today-packing" title={t('today.packing')} summary={t('today.progress', { done: packed, total: trip.packing.length })}>
          <View>
            {trip.packing.map((name) => {
              const done = trip.packed?.includes(name) ?? false;
              return (
                <ListRow
                  key={name}
                  role="checkbox"
                  checked={done}
                  icon={done ? 'checkbox' : 'square-outline'}
                  title={name}
                  onPress={() => void saveTrip({ ...trip, packed: done ? trip.packed?.filter((entry) => entry !== name) : [...(trip.packed ?? []), name] })}
                />
              );
            })}
          </View>
          <Field label={t('today.packingItem')} value={item} onChangeText={setItem} />
          <Button
            icon="add"
            label={t('today.packingAdd')}
            tone="secondary"
            disabled={!item.trim() || trip.packing.includes(item.trim())}
            onPress={() => {
              void saveTrip({ ...trip, packing: [...trip.packing, item.trim()] });
              setItem('');
            }}
          />
        </Disclosure>
      </View>
    </Page>
  );
}
