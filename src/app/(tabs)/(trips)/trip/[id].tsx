import { randomUUID } from 'expo-crypto';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { CostPanel, CostSummary } from '@/components/CostPanel';
import { Disclosure } from '@/components/Disclosure';
import { FieldRow } from '@/components/FieldRow';
import { MapPanel } from '@/components/MapPanel';
import { Page } from '@/components/Page';
import { DateField, TimeField } from '@/components/PickerField';
import { PlaceFinder, type SearchKind } from '@/components/PlaceFinder';
import { ActionMenu, Sheet } from '@/components/Sheet';
import { StopEditor } from '@/components/StopEditor';
import { StopList } from '@/components/StopList';
import { StopRow, TRANSPORT_ICONS } from '@/components/StopRow';
import { showToast } from '@/components/Toast';
import { WarningList } from '@/components/WarningList';
import { mapStopsOf } from '@/components/map-types';
import { Body, Button, Card, Chip, Field, IconButton, ListRow, MoneyField, Notice, Segmented, StateView, Txt, Wrap, pressStyle } from '@/components/ui';
import { useLayout } from '@/hooks/use-layout';
import { usePalette } from '@/hooks/use-palette';
import { apiGet } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { coverSource, sceneNames, scenes } from '@/lib/covers';
import { buildGpx, buildIcs, buildKml } from '@/lib/exportFiles';
import { PUBLIC_LIBRARY_ENABLED } from '@/lib/flags';
import { formatDate, formatDistance, formatMoney } from '@/lib/format';
import { changeTransport, insertStop, moveStopToDay, optimizeOrder, patchStop, relinkTrip, removeStop, reorderStops } from '@/lib/itinerary';
import { pickPicture } from '@/lib/pickPicture';
import { saveFile } from '@/lib/saveFile';
import { localIsoDate, newTripId, withStartDate } from '@/lib/tripDates';
import { tripMetrics } from '@/lib/tripMetrics';
import type { Leg, Stop, StopKind, TransportMode, Trip } from '@/lib/types';
import { listWarnings, type TripWarning } from '@/lib/warnings';
import { firebaseEnabled } from '@/services/firebase';
import { subscribeTrip } from '@/services/trips';
import { createEmptyTrip, useAppStore } from '@/store/app-store';
import { TOUCH, radius, space } from '@/theme/tokens';

type RouteAnswer = { durationMin: number; distanceKm: number; geometry: [number, number][] };
type Open = { type: 'stop'; id: string } | { type: 'leg'; id: string } | { type: 'add'; find?: SearchKind } | { type: 'menu' } | { type: 'cover' } | null;

const TRANSPORTS: TransportMode[] = ['car', 'motorbike', 'bus', 'walk'];
const digits = (value: string) => Number(value.replace(/\D/g, '')) || 0;

export default function TripEditorScreen() {
  const { id, destinationId, activityId, budget, partySize, days } = useLocalSearchParams<{ id: string; destinationId?: string; activityId?: string; budget?: string; partySize?: string; days?: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const { split } = useLayout();
  const { colors } = usePalette();
  const locale = useAppStore((state) => state.locale);
  const user = useAppStore((state) => state.user);
  const destinations = useAppStore((state) => state.destinations);
  const stored = useAppStore((state) => state.trips.find((trip) => trip.id === id));
  const saveTrip = useAppStore((state) => state.saveTrip);
  const saveShare = useAppStore((state) => state.saveShare);
  const setPublished = useAppStore((state) => state.setPublished);
  const verified = useAppStore((state) => state.emailVerified);
  const activity = useAppStore((state) => state.activities.find((item) => item.id === activityId));
  const chosen = destinations.find((item) => item.id === destinationId) ?? destinations[0];

  const [trip, setTrip] = useState<Trip>(() => {
    if (stored) return stored;
    const created = createEmptyTrip(user?.uid ?? 'guest', user?.name ?? 'Guest');
    if (budget != null) created.budget = Math.max(0, Number(budget) || 0);
    if (partySize != null) created.partySize = Math.max(1, Math.floor(Number(partySize)) || 1);
    if (chosen) {
      created.destinationId = chosen.id;
      created.destinationName = chosen.name.vi;
      created.title = chosen.name.vi;
      if (activity) {
        created.days[0].stops = [
          {
            id: `stop-${Date.now()}`,
            kind: activity.kind,
            name: activity.name[locale] || activity.name.vi,
            lat: activity.lat ?? chosen.lat,
            lng: activity.lng ?? chosen.lng,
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
  // A new trip starts with its details; later the stops come first.
  const [fresh] = useState(!stored);
  const [history, setHistory] = useState<Trip[]>([]);
  const [dayIndex, setDayIndex] = useState(0);
  const [tab, setTab] = useState<'plan' | 'map'>('plan');
  const [open, setOpen] = useState<Open>(null);
  const [selected, setSelected] = useState<string>();
  const seen = useRef(stored?.updatedAt ?? 0);
  const dirty = useRef(false);

  useEffect(() => {
    if (!storedId) return;
    // Only a newer copy replaces the open plan, so unsaved edits survive the echo of our own save.
    return subscribeTrip(storedId, (remote) => {
      const known = useAppStore.getState().trips.find((item) => item.id === storedId);
      if (!known || remote.updatedAt > known.updatedAt) setTrip(remote);
    });
  }, [storedId]);

  // The group, journal and today screens save the same trip while this one stays open behind them.
  const tripId = trip.id;
  useFocusEffect(
    useCallback(() => {
      const latest = useAppStore.getState().trips.find((item) => item.id === tripId);
      if (!latest || latest.updatedAt <= seen.current) return;
      seen.current = latest.updatedAt;
      const { expenses, people, journal, tickets, packing, packed } = latest;
      setTrip((current) => (dirty.current ? { ...current, expenses, people, journal, tickets, packing, packed } : latest));
    }, [tripId]),
  );

  const index = Math.min(dayIndex, trip.days.length - 1);
  const day = trip.days[index];
  const metrics = tripMetrics(trip);
  const simulated = metrics.result.days[index];
  const warnings = useMemo(() => listWarnings(trip, tripMetrics(trip).result, locale, t), [trip, locale, t]);
  const destination = destinations.find((item) => item.id === trip.destinationId);

  // Guest trips exist only on this device, so whoever opens them here owns them.
  const ownsTrip = trip.ownerId === 'guest' || trip.ownerId === user?.uid;
  const role = ownsTrip ? 'owner' : ((user && trip.roles[user.uid]) ?? 'viewer');
  const canEdit = role !== 'viewer';

  function update(next: Trip) {
    if (!canEdit) return;
    dirty.current = true;
    setHistory((items) => [...items.slice(-19), trip]);
    setTrip(relinkTrip(next));
  }
  const updateDay = (next: Trip['days'][number]) => update({ ...trip, days: trip.days.map((item) => (item.id === next.id ? next : item)) });

  function offerUndo(text: string) {
    const before = trip;
    showToast(text, { action: { label: t('trip.undo'), onPress: () => setTrip(before) } });
  }

  function undo() {
    const previous = history[history.length - 1];
    if (!previous) return;
    setTrip(previous);
    setHistory((items) => items.slice(0, -1));
  }

  async function save(next = trip) {
    if (!canEdit) return;
    await saveTrip(next);
    dirty.current = false;
    const saved = useAppStore.getState().trips.find((item) => item.id === next.id);
    seen.current = saved?.updatedAt ?? seen.current;
  }
  // Viewers have nothing to save, but can still open the related screens.
  const saveThen = (go: () => void) => save().then(go);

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
    if (!day || !canEdit) return;
    const stop: Stop = {
      id: `stop-${Date.now()}`,
      kind,
      name,
      lat: point?.lat ?? null,
      lng: point?.lng ?? null,
      durationMin: kind === 'lodging' ? 60 : 45,
      cost: 0,
      costUnset: true,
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
    setOpen(null);
    setSelected(stop.id);
    offerUndo(t('stop.added', { name }));
  }

  function fix(warning: TripWarning) {
    setDayIndex(warning.dayIndex);
    if (warning.fix?.apply) {
      update(warning.fix.apply(trip));
      offerUndo(t('warn.fixed'));
    } else if (warning.fix?.find) setOpen({ type: 'add', find: warning.fix.find });
  }

  function addDay() {
    const date = new Date(`${trip.startDate || localIsoDate()}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + trip.days.length);
    update({ ...trip, days: [...trip.days, { id: `day-${Date.now()}`, date: date.toISOString().slice(0, 10), startMinutes: 8 * 60, endLimitMinutes: 21 * 60, stops: [], legs: [] }] });
    setDayIndex(trip.days.length);
  }

  async function removeDay() {
    if (!day || (day.stops.length && !(await confirm(t('trip.confirmRemoveDay', { date: formatDate(day.date, locale) }))))) return;
    update(withStartDate({ ...trip, days: trip.days.filter((item) => item.id !== day.id) }, trip.startDate));
    setDayIndex(Math.max(0, index - 1));
  }

  const failed = (key: string) => () => showToast(t(key), { failed: true });
  const exportFile = (name: string, text: string, type: string) => Promise.resolve(saveFile(name, text, type)).catch(failed('trip.exportFailed'));

  function share() {
    if (firebaseEnabled && !user) return router.push('/login');
    // Anyone with the link can read it, so the id must be impossible to guess.
    const shareId = trip.shareId ?? `share-${randomUUID()}`;
    const shared = { ...trip, shareId };
    setTrip(shared);
    return save(shared)
      .then(() => saveShare(shareId, shared))
      .then(() => router.push(`/share/${shareId}`))
      .catch(failed('auth.failed'));
  }

  function publish() {
    const next = trip.visibility !== 'public';
    if (next && !(user && verified)) return router.push('/login');
    return setPublished(trip, next).then(setTrip, failed('auth.failed'));
  }

  function duplicate() {
    const { shareId: _source, ...rest } = trip;
    const copy = { ...rest, id: newTripId(), title: t('trip.copyOf', { title: trip.title }), visibility: 'private' as const };
    return saveTrip(copy).then(() => router.push(`/trip/${copy.id}`));
  }

  const legInfo = (leg: Leg | undefined) => {
    if (!leg) return undefined;
    const drive = simulated?.events.find((event) => event.legId === leg.id);
    return { leg, minutes: drive ? drive.to - drive.from : leg.durationMin, transport: trip.transport, onPress: canEdit ? () => setOpen({ type: 'leg', id: leg.id }) : undefined };
  };
  const legTo = (stop: Stop | undefined) => day?.legs.find((leg) => leg.toStopId === stop?.id);

  const openStop = open?.type === 'stop' ? day?.stops.find((stop) => stop.id === open.id) : undefined;
  const openLeg = open?.type === 'leg' ? day?.legs.find((leg) => leg.id === open.id) : undefined;
  const lodgingLeg = day?.legs.find((leg) => !day.stops.some((stop) => stop.id === leg.fromStopId));
  const map = (
    <MapPanel
      stops={mapStopsOf(day?.stops ?? [])}
      route={day?.legs.flatMap((leg) => leg.geometry) ?? []}
      selectedId={selected}
      onStopPress={(stopId) => {
        setSelected(stopId);
        if (canEdit) setOpen({ type: 'stop', id: stopId });
      }}
      onMapPress={canEdit ? (lat, lng) => addStop('visit', t('stop.visit'), { lat, lng }) : undefined}
    />
  );
  const tabs = (
    <Segmented
      label={t('trip.view')}
      value={tab}
      options={[
        { value: 'plan', label: t('trip.planTab'), icon: 'list-outline' },
        { value: 'map', label: t('trip.mapTab'), icon: 'map-outline' },
      ]}
      onChange={setTab}
    />
  );
  const details = (
    <View>
      <Disclosure
        id={`trip-info-${trip.id}`}
        title={t('trip.info')}
        summary={[t(`transport.${trip.transport}`), t('trip.people', { count: trip.partySize }), formatMoney(trip.budget, locale)].join(' · ')}
        initial={!stored && canEdit}
      >
        <Field label={t('trip.title')} value={trip.title} editable={canEdit} onChangeText={(title) => update({ ...trip, title })} next />
        <Field label={t('trip.destination')} value={trip.destinationName} editable={canEdit} onChangeText={(destinationName) => update({ ...trip, destinationName })} />
        <DateField label={t('trip.date')} value={trip.startDate} disabled={!canEdit} onChange={(startDate) => update(withStartDate(trip, startDate))} />
        <Txt size="sm" weight="600" color={colors.muted}>
          {t('trip.transport')}
        </Txt>
        <Wrap label={t('trip.transport')}>
          {TRANSPORTS.map((transport) => (
            <Chip key={transport} icon={TRANSPORT_ICONS[transport]} label={t(`transport.${transport}`)} selected={trip.transport === transport} onPress={() => update(changeTransport(trip, transport))} />
          ))}
        </Wrap>
        <FieldRow>
          <MoneyField label={t('trip.budget')} value={String(trip.budget)} editable={canEdit} onChangeText={(value) => update({ ...trip, budget: digits(value) })} next />
          <Field label={t('trip.party')} value={String(trip.partySize)} editable={canEdit} keyboardType="number-pad" onChangeText={(value) => update({ ...trip, partySize: Math.max(1, digits(value)) })} />
        </FieldRow>
      </Disclosure>
      <Disclosure id={`trip-time-${trip.id}`} title={t('trip.timeSettings')} summary={t('trip.timeSummary', { peak: trip.peakFactor ?? 1, buffer: trip.bufferMinutes ?? 0 })}>
        <Txt size="sm" weight="600" color={colors.muted}>
          {t('trip.peak')}
        </Txt>
        <Wrap label={t('trip.peak')}>
          {[...new Set([1, 1.25, 1.5, 2, trip.peakFactor ?? 1])].sort().map((factor) => (
            <Chip key={factor} label={`×${factor}`} selected={(trip.peakFactor ?? 1) === factor} onPress={() => update({ ...trip, peakFactor: factor })} />
          ))}
        </Wrap>
        <Field label={t('trip.buffer')} suffix={t('time.minutes')} hint={t('trip.bufferHint')} value={String(trip.bufferMinutes ?? 0)} editable={canEdit} keyboardType="number-pad" onChangeText={(value) => update({ ...trip, bufferMinutes: digits(value) })} />
      </Disclosure>
      <Disclosure id={`trip-cost-${trip.id}`} title={t('cost.details')} summary={t('cost.detailsSummary')}>
        <CostPanel trip={trip} locale={locale} />
      </Disclosure>
      <ListRow icon="people-outline" title={t('group.title')} sub={t('group.sub')} onPress={() => void saveThen(() => router.push({ pathname: '/group/[id]', params: { id: trip.id } }))} />
      <ListRow icon="book-outline" title={t('journal.title')} last onPress={() => void saveThen(() => router.push({ pathname: '/journal/[id]', params: { id: trip.id } }))} />
    </View>
  );
  const inView = warnings.filter((item) => !day?.stops.some((stop) => stop.id === item.stopId) && (!item.stopId || item.dayIndex === index));

  return (
    <>
      <Page
        title={trip.title || t('trip.create')}
        subtitle={[trip.destinationName, formatDate(trip.startDate, locale), t('trip.dayCount', { count: trip.days.length })].filter(Boolean).join(' · ')}
        image={coverSource(trip, destination)}
        back="/trips"
        action={<Button icon="play" label={t('trip.simulate')} onPress={() => saveThen(() => router.push(`/simulate/${trip.id}`))} />}
        right={(color, background) => (
          <>
            {canEdit ? <SaveButton color={color} background={background} onPress={() => save().then(() => showToast(t('trip.saved')))} /> : null}
            <IconButton icon="ellipsis-vertical" label={t('common.moreActions')} color={color} background={background} size={44} onPress={() => setOpen({ type: 'menu' })} />
          </>
        )}
        fill={
          !split && tab === 'map' ? (
            <View style={{ flex: 1 }}>
              <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>{tabs}</View>
              {map}
            </View>
          ) : undefined
        }
        aside={map}
      >
        {split ? null : tabs}
        {canEdit ? null : <Notice>{t('trip.viewOnly')}</Notice>}
        <Card>
          <CostSummary trip={trip} locale={locale} />
        </Card>
        <WarningList warnings={inView} onFix={canEdit ? fix : undefined} />
        {fresh ? details : null}
        <Wrap label={t('trip.days')}>
          {trip.days.map((item, number) => {
            const count = warnings.filter((warning) => warning.dayIndex === number && warning.type !== 'OVER_BUDGET').length;
            const label = [t('trip.dayNumber', { number: number + 1 }), formatDate(item.date, locale)].filter(Boolean).join(' · ');
            return <Chip key={item.id} icon={count ? 'warning-outline' : undefined} label={label} accessibilityLabel={count ? `${label}. ${t('warn.count', { count })}` : label} selected={number === index} onPress={() => setDayIndex(number)} />;
          })}
          {canEdit ? <Button icon="add" label={t('trip.addDay')} tone="ghost" onPress={addDay} /> : null}
        </Wrap>
        {day ? (
          <Card>
            <FieldRow>
              <TimeField label={t('trip.start')} minutes={day.startMinutes} disabled={!canEdit} onChange={(startMinutes) => updateDay({ ...day, startMinutes })} />
              {canEdit && trip.days.length > 1 ? (
                <View style={{ flex: 1, justifyContent: 'flex-end' }}>
                  <Button icon="trash-outline" label={t('trip.removeDay')} tone="ghost" onPress={removeDay} />
                </View>
              ) : null}
            </FieldRow>
            {lodgingLeg ? <Body>{t('trip.fromLodging', { distance: formatDistance(lodgingLeg.distanceKm, locale) })}</Body> : null}
            {day.stops.length ? (
              <StopList
                stops={day.stops}
                canEdit={canEdit}
                onReorder={(from, to) => updateDay(reorderStops(day, from, to, trip.transport))}
                renderStop={(stop, position) => (
                  <StopRow
                    stop={stop}
                    number={position + 1}
                    timing={simulated?.timeline.find((item) => item.stopId === stop.id)}
                    leg={legInfo(position < day.stops.length - 1 ? legTo(day.stops[position + 1]) : undefined)}
                    warnings={warnings.filter((item) => item.stopId === stop.id)}
                    locale={locale}
                    selected={stop.id === selected}
                    draggable={canEdit}
                    onPress={canEdit ? () => setOpen({ type: 'stop', id: stop.id }) : undefined}
                    onFix={canEdit ? fix : undefined}
                  />
                )}
              />
            ) : (
              <StateView icon="location-outline" title={t('trip.dayEmpty')} body={canEdit ? t('trip.dayEmptyHint') : undefined} />
            )}
            {canEdit ? <Button icon="add" label={t('trip.addStop')} tone="secondary" onPress={() => setOpen({ type: 'add' })} /> : null}
          </Card>
        ) : null}
        {fresh ? null : details}
      </Page>

      <Sheet open={Boolean(openStop)} title={openStop?.name ?? ''} onClose={() => setOpen(null)}>
        {openStop && day ? (
          <StopEditor
            key={openStop.id}
            stop={openStop}
            timing={simulated?.timeline.find((item) => item.stopId === openStop.id)}
            position={day.stops.indexOf(openStop)}
            count={day.stops.length}
            otherDays={trip.days.flatMap((item, number) => (item.id === day.id ? [] : [{ day: item, number: number + 1 }]))}
            votes={trip.votes?.[openStop.id]?.length ?? 0}
            locale={locale}
            onPatch={(patch) => update(patchStop(trip, openStop.id, patch))}
            onRemove={() => {
              setOpen(null);
              update(removeStop(trip, openStop.id));
              offerUndo(t('stop.removed', { name: openStop.name }));
            }}
            onMove={(dayId) => {
              setOpen(null);
              update(moveStopToDay(trip, openStop.id, dayId));
              offerUndo(t('stop.moved', { name: openStop.name }));
            }}
            onShift={(to) => updateDay(reorderStops(day, day.stops.indexOf(openStop), to, trip.transport))}
            onVote={() => {
              const uid = user?.uid ?? 'guest';
              const current = trip.votes?.[openStop.id] ?? [];
              update({ ...trip, votes: { ...trip.votes, [openStop.id]: current.includes(uid) ? current.filter((item) => item !== uid) : [...current, uid] } });
            }}
          />
        ) : null}
      </Sheet>
      <Sheet open={Boolean(openLeg)} title={t('trip.leg')} onClose={() => setOpen(null)}>
        {openLeg && day ? (
          <>
            <Body>{openLeg.distanceKm ? [formatDistance(openLeg.distanceKm, locale), openLeg.routed ? '' : t('trip.legEstimate')] : [t('trip.noDistance')].filter(Boolean).join(' · ')}</Body>
            <MoneyField
              label={t('trip.legCost')}
              value={openLeg.cost == null ? '' : String(openLeg.cost)}
              placeholder={t('stop.noPrice')}
              onChangeText={(value) => updateDay({ ...day, legs: day.legs.map((item) => (item.id === openLeg.id ? { ...item, cost: value === '' ? null : digits(value) } : item)) })}
            />
            <Body>{t('trip.legNote', { transport: t(`transport.${trip.transport}`) })}</Body>
          </>
        ) : null}
      </Sheet>
      <Sheet open={open?.type === 'add'} title={t('trip.addStop')} onClose={() => setOpen(null)}>
        {open?.type === 'add' && day ? (
          <PlaceFinder day={day} simulation={simulated} fallback={destination ? { lat: destination.lat, lng: destination.lng } : null} locale={locale} interests={user?.interests ?? []} start={open.find} onAdd={addStop} />
        ) : null}
      </Sheet>
      <Sheet open={open?.type === 'cover'} title={t('trip.cover')} onClose={() => setOpen(null)}>
        <Button
          icon="image-outline"
          label={t('trip.coverUpload')}
          tone="secondary"
          onPress={() =>
            pickPicture(960, 540).then((cover) => {
              if (!cover) return;
              update({ ...trip, cover });
              setOpen(null);
            }, failed('ticket.failed'))
          }
        />
        <View role="radiogroup" aria-label={t('trip.cover')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {sceneNames.map((name) => (
            <Pressable
              key={name}
              role="radio"
              aria-checked={trip.cover === name}
              accessibilityLabel={t(`scene.${name}`)}
              onPress={() => {
                update({ ...trip, cover: name });
                setOpen(null);
              }}
              style={({ pressed }) => [{ width: '47%', gap: space.xs }, pressStyle(pressed)]}
            >
              <Image source={scenes[name]} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md, borderWidth: trip.cover === name ? 3 : 0, borderColor: colors.accent }} />
              <Txt size="sm">{t(`scene.${name}`)}</Txt>
            </Pressable>
          ))}
        </View>
      </Sheet>
      <ActionMenu
        open={open?.type === 'menu'}
        title={t('common.moreActions')}
        onClose={() => setOpen(null)}
        actions={[
          { icon: 'arrow-undo-outline', label: t('trip.undo'), onPress: undo, disabled: !history.length, hidden: !canEdit },
          { icon: 'color-wand-outline', label: t('trip.optimize'), hidden: !canEdit, disabled: (day?.stops.length ?? 0) < 3, onPress: () => {
            if (!day) return;
            updateDay(optimizeOrder(day, trip.transport));
            offerUndo(t('trip.optimized'));
          } },
          { icon: 'image-outline', label: t('trip.cover'), hidden: !canEdit, onPress: () => setOpen({ type: 'cover' }) },
          { icon: 'copy-outline', label: t('trip.duplicate'), onPress: duplicate },
          { icon: 'share-social-outline', label: t('trip.share'), hidden: !canEdit, onPress: share },
          { icon: 'document-text-outline', label: t('trip.exportPdf'), onPress: () => import('@/lib/pdf').then(({ savePdf }) => savePdf(trip, locale)).catch(failed('trip.exportFailed')) },
          { icon: 'calendar-outline', label: t('trip.exportIcs'), onPress: () => exportFile(`${trip.id}.ics`, buildIcs(trip, locale), 'text/calendar') },
          { icon: 'download-outline', label: t('trip.exportGpx'), onPress: () => exportFile(`${trip.id}.gpx`, buildGpx(trip), 'application/gpx+xml') },
          { icon: 'download-outline', label: t('trip.exportKml'), onPress: () => exportFile(`${trip.id}.kml`, buildKml(trip), 'application/vnd.google-earth.kml+xml') },
          { icon: 'library-outline', label: trip.visibility === 'public' ? t('trip.unpublish') : t('trip.publish'), hidden: role !== 'owner' || !(PUBLIC_LIBRARY_ENABLED || trip.visibility === 'public'), onPress: publish },
        ]}
      />
    </>
  );
}

function SaveButton({ color, background, onPress }: { color?: string; background: string; onPress: () => Promise<unknown> }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const [busy, setBusy] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('trip.save')}
      aria-busy={busy}
      disabled={busy}
      hitSlop={(TOUCH - 44) / 2}
      onPress={() => {
        setBusy(true);
        void onPress().finally(() => setBusy(false));
      }}
      style={({ pressed }) => [{ minHeight: 44, borderRadius: 22, paddingHorizontal: space.lg, justifyContent: 'center', backgroundColor: background, opacity: busy ? 0.6 : 1 }, pressStyle(pressed)]}
    >
      <Txt weight="700" color={color ?? colors.accent}>
        {t('trip.saveShort')}
      </Txt>
    </Pressable>
  );
}
