import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CostPanel } from '@/components/CostPanel';
import { ExpensePanel } from '@/components/ExpensePanel';
import { FadeInView } from '@/components/FadeInView';
import { PlaceFinder } from '@/components/PlaceFinder';
import { StopCard } from '@/components/StopCard';
import { StopList } from '@/components/StopList';
import { TimeField } from '@/components/TimeField';
import TripMap from '@/components/TripMap';
import { Body, Button, Field, Screen, Title } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { apiGet } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { buildGpx, buildIcs, buildKml } from '@/lib/exportFiles';
import { PUBLIC_LIBRARY_ENABLED } from '@/lib/flags';
import { changeTransport, insertStop, moveStopToDay, optimizeOrder, patchStop, relinkTrip, removeStop, reorderStops } from '@/lib/itinerary';
import { saveFile } from '@/lib/saveFile';
import { simulateTrip } from '@/lib/simulate';
import { localIsoDate, withStartDate } from '@/lib/tripDates';
import type { Stop, StopKind, TransportMode, Trip } from '@/lib/types';
import { firebaseEnabled } from '@/services/firebase';
import { subscribeTrip } from '@/services/trips';
import { createEmptyTrip, useAppStore } from '@/store/app-store';

type RouteAnswer = { durationMin: number; distanceKm: number; geometry: [number, number][] };

export default function TripEditorScreen() {
  const { id, destinationId, activityId, budget, partySize, days } = useLocalSearchParams<{ id: string; destinationId?: string; activityId?: string; budget?: string; partySize?: string; days?: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors, mode } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const user = useAppStore((state) => state.user);
  const destinations = useAppStore((state) => state.destinations);
  const stored = useAppStore((state) => state.trips.find((trip) => trip.id === id));
  const saveTrip = useAppStore((state) => state.saveTrip);
  const saveShare = useAppStore((state) => state.saveShare);
  const setPublished = useAppStore((state) => state.setPublished);
  const verified = useAppStore((state) => state.emailVerified);
  const inviteMember = useAppStore((state) => state.inviteMember);
  const destination = destinations.find((item) => item.id === destinationId) ?? destinations[0];

  const activity = useAppStore((state) => state.activities.find((item) => item.id === activityId));

  const [trip, setTrip] = useState<Trip>(() => {
    if (stored) return stored;
    const created = createEmptyTrip(user?.uid ?? 'guest', user?.name ?? 'Guest');
    if (budget != null) created.budget = Math.max(0, Number(budget) || 0);
    if (partySize != null) created.partySize = Math.max(1, Math.floor(Number(partySize)) || 1);
    if (destination) {
      created.destinationId = destination.id;
      created.destinationName = destination.name.vi;
      created.title = destination.name.vi;
      if (activity) {
        created.days[0].stops = [
          {
            id: `stop-${Date.now()}`,
            kind: activity.kind,
            name: activity.name[locale] || activity.name.vi,
            lat: activity.lat ?? destination.lat,
            lng: activity.lng ?? destination.lng,
            durationMin: activity.durationMin,
            cost: activity.cost,
            costScope: activity.kind === 'lodging' ? 'group' : 'person',
            fixedStart: null,
            openMinutes: activity.openMinutes,
            closeMinutes: activity.closeMinutes,
            indoor: activity.indoor,
            placeId: activity.id,
            arrived: false,
            skipped: false,
          },
        ];
      }
    }
    const extra = Math.min(13, Math.max(0, Math.floor(Number(days) || 1) - 1));
    created.days.push(...Array.from({ length: extra }, (_, index) => ({ ...created.days[0], id: `${created.days[0].id}-${index + 2}`, stops: [], legs: [] })));
    return withStartDate(created, localIsoDate());
  });
  const storedId = stored?.id;
  const [history, setHistory] = useState<Trip[]>([]);
  const [dayIndex, setDayIndex] = useState(0);
  const [placeQuery, setPlaceQuery] = useState('');
  const [tab, setTab] = useState<'plan' | 'map'>('plan');
  const [message, setMessage] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');

  useEffect(() => {
    if (!storedId) return;
    // Only a newer copy replaces the open plan, so unsaved edits survive the echo of our own save.
    return subscribeTrip(storedId, (remote) => {
      const known = useAppStore.getState().trips.find((item) => item.id === storedId);
      if (!known || remote.updatedAt > known.updatedAt) setTrip(remote);
    });
  }, [storedId]);

  const day = trip.days[dayIndex];
  const simulation = useMemo(
    () =>
      simulateTrip(
        trip.days,
        { delayMinutes: 0, rain: false, peakFactor: trip.peakFactor ?? 1, bufferMinutes: trip.bufferMinutes ?? 0 },
        trip.budget,
        trip.partySize,
      ),
    [trip],
  );

  // Guest trips exist only on this device, so whoever opens them here owns them.
  const ownsTrip = trip.ownerId === 'guest' || trip.ownerId === user?.uid;
  const role = ownsTrip ? 'owner' : ((user && trip.roles[user.uid]) ?? 'viewer');
  const canEdit = role !== 'viewer';

  function update(next: Trip) {
    if (!canEdit) return;
    setHistory((items) => [...items.slice(-19), trip]);
    setTrip(relinkTrip(next));
  }

  // Each new pair of stops gets a real route once; the straight-line estimate stays if routing fails.
  const requested = useRef(new Set<string>());
  useEffect(() => {
    if (!canEdit) return;
    const places = new Map(trip.days.flatMap((item) => item.stops).map((stop) => [stop.id, stop]));
    for (const leg of trip.days.flatMap((item) => item.legs)) {
      const from = places.get(leg.fromStopId);
      const to = places.get(leg.toStopId);
      if (leg.routed || leg.distanceKm === 0 || from?.lat == null || from.lng == null || to?.lat == null || to.lng == null) continue;
      const key = `${leg.id}:${trip.transport}`;
      if (requested.current.has(key)) continue;
      requested.current.add(key);
      const transport = trip.transport;
      void apiGet<RouteAnswer>(`/api/route?from=${from.lng},${from.lat}&to=${to.lng},${to.lat}&mode=${transport}`)
        .then(({ durationMin, distanceKm, geometry }) => {
          setTrip((current) =>
            current.transport !== transport
              ? current
              : {
                  ...current,
                  days: current.days.map((item) => ({
                    ...item,
                    legs: item.legs.map((entry) => (entry.id === leg.id ? { ...entry, durationMin, distanceKm, geometry, routed: true } : entry)),
                  })),
                },
          );
        })
        .catch(() => undefined);
    }
  }, [canEdit, trip.days, trip.transport]);

  function addStop(kind: StopKind, name: string, point: { lat: number; lng: number } | null, extra: Partial<Stop> = {}, beforeId?: string) {
    if (!day) return;
    setPlaceQuery('');
    const stop: Stop = {
      id: `stop-${Date.now()}`,
      kind,
      name,
      lat: point?.lat ?? null,
      lng: point?.lng ?? null,
      durationMin: kind === 'lodging' ? 60 : 45,
      cost: 0,
      costScope: kind === 'lodging' ? 'group' : 'person',
      fixedStart: kind === 'lodging' ? 20 * 60 : null,
      openMinutes: null,
      closeMinutes: null,
      indoor: kind !== 'visit',
      placeId: null,
      arrived: false,
      skipped: false,
      ...extra,
    };
    update(insertStop(trip, day.id, stop, beforeId));
  }

  function invite(role: 'editor' | 'viewer') {
    if (!inviteEmail.includes('@')) return;
    void saveTrip(trip)
      .then(() => inviteMember(trip.id, inviteEmail, role))
      .then(
        () => setInviteMessage(t('trip.invited')),
        () => setInviteMessage(t('trip.inviteFailed')),
      );
  }

  function exportFile(name: string, text: string, type: string) {
    setMessage('');
    return Promise.resolve(saveFile(name, text, type)).catch(() => setMessage(t('trip.exportFailed')));
  }

  const mapStops = (day?.stops ?? [])
    .filter((stop) => stop.lat != null && stop.lng != null)
    .map((stop) => ({ id: stop.id, lat: stop.lat as number, lng: stop.lng as number, name: stop.name }));
  const route = day?.legs.flatMap((leg) => leg.geometry) ?? [];
  const wide = width >= 1024;
  const medium = width >= 768 && width < 1024;
  const showPlan = wide || medium || tab === 'plan';
  const showMap = wide || medium || tab === 'map';
  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', minHeight: 0 }}>
          {showPlan ? (
            <ScrollView style={{ flex: 1, minHeight: 0 }} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
              <Title>{t('trip.create')}</Title>
              {!canEdit ? <Body>{t('trip.viewOnly')}</Body> : null}
              <Field label={t('trip.title')} value={trip.title} onChangeText={(title) => canEdit && update({ ...trip, title })} />
              <Field label={t('trip.destination')} value={trip.destinationName} onChangeText={(destinationName) => canEdit && update({ ...trip, destinationName })} />
              <Field label={t('trip.date')} value={trip.startDate} onChangeText={(startDate) => canEdit && update(withStartDate(trip, startDate))} />
              <TimeField
                label={t('trip.start')}
                minutes={day?.startMinutes ?? 480}
                onChange={(startMinutes) => {
                  if (!day || !canEdit) return;
                  update({
                    ...trip,
                    days: trip.days.map((item) => (item.id === day.id ? { ...item, startMinutes } : item)),
                  });
                }}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(['car', 'motorbike', 'bus', 'walk'] as TransportMode[]).map((transport) => (
                  <Button key={transport} label={t(`transport.${transport}`)} tone={trip.transport === transport ? 'primary' : 'secondary'} onPress={() => canEdit && update(changeTransport(trip, transport))} />
                ))}
              </View>
              <Field label={t('trip.budget')} value={String(trip.budget)} keyboardType="numeric" onChangeText={(value) => canEdit && update({ ...trip, budget: Number(value) || 0 })} />
              <Field label={t('trip.party')} value={String(trip.partySize)} keyboardType="numeric" onChangeText={(value) => canEdit && update({ ...trip, partySize: Math.max(1, Number(value) || 1) })} />
              <Field label={t('trip.peak')} value={String(trip.peakFactor ?? 1)} keyboardType="numeric" onChangeText={(value) => canEdit && update({ ...trip, peakFactor: Number(value) || 1 })} />
              <Field label={t('trip.buffer')} value={String(trip.bufferMinutes ?? 0)} keyboardType="numeric" onChangeText={(value) => canEdit && update({ ...trip, bufferMinutes: Number(value) || 0 })} />
              <CostPanel trip={trip} locale={locale} />
              {simulation.warnings.map((warning, index) => (
                <FadeInView key={`${warning.type}-${index}`}>
                  <Text style={{ color: colors.warning }}>⚠ {t(`warn.${warning.type}`)}</Text>
                </FadeInView>
              ))}
              {day && canEdit ? (
                <PlaceFinder
                  day={day}
                  simulation={simulation.days[dayIndex]}
                  fallback={destination ? { lat: destination.lat, lng: destination.lng } : null}
                  locale={locale}
                  interests={user?.interests ?? []}
                  query={placeQuery}
                  onQuery={setPlaceQuery}
                  onAdd={addStop}
                />
              ) : null}
              {trip.days.map((item, index) => (
                <Button key={item.id} label={item.date} tone={index === dayIndex ? 'primary' : 'secondary'} onPress={() => setDayIndex(index)} />
              ))}
              <Button
                label={t('trip.addDay')}
                tone="secondary"
                onPress={() => {
                  const date = new Date(`${trip.startDate || '2026-12-24'}T00:00:00Z`);
                  date.setUTCDate(date.getUTCDate() + trip.days.length);
                  update({
                    ...trip,
                    days: [
                      ...trip.days,
                      {
                        id: `day-${Date.now()}`,
                        date: date.toISOString().slice(0, 10),
                        startMinutes: 8 * 60,
                        endLimitMinutes: 21 * 60,
                        stops: [],
                        legs: [],
                      },
                    ],
                  });
                }}
              />
              {day ? (
                <StopList
                  stops={day.stops}
                  labels={{ visit: t('stop.visit'), meal: t('stop.meal'), rest: t('stop.rest'), lodging: t('stop.lodging') }}
                  onReorder={(from, to) => {
                    if (!canEdit) return;
                    const next = reorderStops(day, from, to, trip.transport);
                    update({ ...trip, days: trip.days.map((item) => (item.id === day.id ? next : item)) });
                  }}
                />
              ) : null}
              {day && canEdit && trip.days.length > 1 ? (
                <Button
                  label={`${t('trip.removeDay')} ${day.date}`}
                  tone="secondary"
                  onPress={async () => {
                    if (day.stops.length && !(await confirm(t('trip.confirmRemoveDay', { date: day.date })))) return;
                    update(withStartDate({ ...trip, days: trip.days.filter((item) => item.id !== day.id) }, trip.startDate));
                    setDayIndex(Math.max(0, dayIndex - 1));
                  }}
                />
              ) : null}
              {day?.stops.map((stop) => (
                <StopCard
                  key={stop.id}
                  stop={stop}
                  timing={simulation.days[dayIndex]?.timeline.find((item) => item.stopId === stop.id)}
                  otherDays={trip.days.filter((item) => item.id !== day.id)}
                  votes={trip.votes?.[stop.id]?.length ?? 0}
                  locale={locale}
                  canEdit={canEdit}
                  onPatch={(patch) => update(patchStop(trip, stop.id, patch))}
                  onRemove={() => update(removeStop(trip, stop.id))}
                  onMove={(dayId) => update(moveStopToDay(trip, stop.id, dayId))}
                  onVote={() => {
                    const uid = user?.uid ?? 'guest';
                    const current = trip.votes?.[stop.id] ?? [];
                    update({ ...trip, votes: { ...trip.votes, [stop.id]: current.includes(uid) ? current.filter((item) => item !== uid) : [...current, uid] } });
                  }}
                />
              ))}
              {day?.legs.map((leg) => (
                <Field
                  key={leg.id}
                  label={`${t('cost.drive')} ${leg.distanceKm} km`}
                  value={leg.cost == null ? '' : String(leg.cost)}
                  keyboardType="numeric"
                  onChangeText={(value) => {
                    const legs = day.legs.map((item) => (item.id === leg.id ? { ...item, cost: value === '' ? null : Number(value) || 0 } : item));
                    update({ ...trip, days: trip.days.map((entry) => (entry.id === day.id ? { ...entry, legs } : entry)) });
                  }}
                />
              ))}
              <Button label={t('trip.undo')} tone="secondary" onPress={() => {
                const previous = history[history.length - 1];
                if (!previous) return;
                setTrip(previous);
                setHistory((items) => items.slice(0, -1));
              }} />
              <Button
                label={t('trip.duplicate')}
                tone="secondary"
                onPress={() => {
                  const { shareId: _source, ...rest } = trip;
                  const copy = { ...rest, id: `trip-${Date.now()}`, title: t('trip.copyOf', { title: trip.title }), visibility: 'private' as const };
                  void saveTrip(copy).then(() => router.push(`/trip/${copy.id}`));
                }}
              />
              <Button
                label={t('trip.optimize')}
                tone="secondary"
                onPress={() => {
                  if (!day) return;
                  const next = optimizeOrder(day, trip.transport);
                  update({ ...trip, days: trip.days.map((item) => (item.id === day.id ? next : item)) });
                }}
              />
              <Field label={t('trip.invite')} value={inviteEmail} onChangeText={setInviteEmail} autoCapitalize="none" />
              <Button label={t('trip.inviteEditor')} tone="secondary" onPress={() => invite('editor')} />
              <Button label={t('trip.inviteViewer')} tone="secondary" onPress={() => invite('viewer')} />
              {inviteMessage ? <Body>{inviteMessage}</Body> : null}
              <ExpensePanel trip={trip} dayId={day?.id ?? ''} locale={locale} canEdit={canEdit} onChange={(patch) => update({ ...trip, ...patch })} />
              <Button
                label={t('journal.title')}
                tone="secondary"
                onPress={() => void saveTrip(trip).then(() => router.push({ pathname: '/journal/[id]', params: { id: trip.id } }))}
              />
              <Button
                label={t('trip.save')}
                disabled={!canEdit}
                onPress={() => saveTrip(trip)}
              />
              <Button
                label={t('trip.simulate')}
                onPress={() => saveTrip(trip).then(() => router.push(`/simulate/${trip.id}`))}
              />
              <Button label={t('trip.exportIcs')} tone="secondary" onPress={() => exportFile(`${trip.id}.ics`, buildIcs(trip, locale), 'text/calendar')} />
              <Button label={t('trip.exportGpx')} tone="secondary" onPress={() => exportFile(`${trip.id}.gpx`, buildGpx(trip), 'application/gpx+xml')} />
              <Button label={t('trip.exportKml')} tone="secondary" onPress={() => exportFile(`${trip.id}.kml`, buildKml(trip), 'application/vnd.google-earth.kml+xml')} />
              <Button
                label={t('trip.exportPdf')}
                tone="secondary"
                onPress={async () => {
                  setMessage('');
                  await import('@/lib/pdf')
                    .then(({ savePdf }) => savePdf(trip, locale))
                    .catch(() => setMessage(t('trip.exportFailed')));
                }}
              />
              <Button
                label={t('trip.share')}
                tone="secondary"
                onPress={() => {
                  if (firebaseEnabled && !user) {
                    router.push('/login');
                    return undefined;
                  }
                  // Anyone with the link can read it, so the id must be impossible to guess.
                  const shareId = trip.shareId ?? `share-${randomUUID()}`;
                  const shared = { ...trip, shareId };
                  setTrip(shared);
                  return saveTrip(shared)
                    .then(() => saveShare(shareId, shared))
                    .then(() => router.push(`/share/${shareId}`))
                    .catch(() => setMessage(t('auth.failed')));
                }}
              />
              {role === 'owner' && (PUBLIC_LIBRARY_ENABLED || trip.visibility === 'public') ? (
                <Button
                  label={trip.visibility === 'public' ? t('trip.unpublish') : t('trip.publish')}
                  tone="secondary"
                  onPress={() => {
                    const publish = trip.visibility !== 'public';
                    if (publish && !(user && verified)) {
                      router.push('/login');
                      return undefined;
                    }
                    return setPublished(trip, publish).then(setTrip, () => setMessage(t('auth.failed')));
                  }}
                />
              ) : null}
              {message ? <Body>{message}</Body> : null}
            </ScrollView>
          ) : null}
          {showMap ? (
            <View style={{ flex: medium ? undefined : 1, height: medium ? 280 : undefined, minHeight: 240, overflow: 'hidden' }}>
              <TripMap
                stops={mapStops}
                route={route}
                dark={mode === 'dark'}
                onMapPress={(lat, lng) => addStop('visit', placeQuery || t('stop.visit'), { lat, lng })}
              />
              <View style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.background }}>
                <Body>{t('map.attribution')}</Body>
                <Body>{t('map.islands')}</Body>
              </View>
            </View>
          ) : null}
        </View>
        {!wide && !medium ? (
          <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 8 }}>
            <View style={{ flex: 1 }}>
              <Button label={t('trip.planTab')} tone={tab === 'plan' ? 'primary' : 'secondary'} onPress={() => setTab('plan')} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label={t('trip.mapTab')} tone={tab === 'map' ? 'primary' : 'secondary'} onPress={() => setTab('map')} />
            </View>
          </View>
        ) : null}
      </SafeAreaView>
    </Screen>
  );
}
