import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { formatMinutes, formatMoney } from '@/lib/format';
import type { LocaleCode, Stop, TimelineItem, TripDay } from '@/lib/types';

import { TimeField } from './TimeField';
import { Body, Button, Card, Field } from './ui';

export const STOP_ICONS: Record<Stop['kind'], string> = { visit: '🏛', meal: '🍜', rest: '☕', lodging: '🛏' };

const digits = (value: string) => Number(value.replace(/\D/g, '')) || 0;

export function StopCard({
  stop,
  timing,
  otherDays,
  votes,
  locale,
  canEdit,
  onPatch,
  onRemove,
  onMove,
  onVote,
}: {
  stop: Stop;
  timing: TimelineItem | undefined;
  otherDays: TripDay[];
  votes: number;
  locale: LocaleCode;
  canEdit: boolean;
  onPatch: (patch: Partial<Stop>) => void;
  onRemove: () => void;
  onMove: (dayId: string) => void;
  onVote: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const [open, setOpen] = useState(false);
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;
  return (
    <Card>
      <Text style={{ color: colors[stop.kind], fontWeight: '700' }}>
        {STOP_ICONS[stop.kind]} {t(`stop.${stop.kind}`)} · {stop.name}
      </Text>
      {timing ? (
        <Body>
          {formatMinutes(timing.arrive, locale)} – {formatMinutes(timing.leave, locale)} · {t('cost.soFar')}: {formatMoney(timing.costSoFar, locale)}
        </Body>
      ) : null}
      {canEdit ? (
        <>
          <Field label={t('stop.cost')} value={String(stop.cost)} keyboardType="numeric" onChangeText={(value) => onPatch({ cost: digits(value) })} />
          <Field label={t('trip.duration')} value={String(stop.durationMin)} keyboardType="numeric" onChangeText={(value) => onPatch({ durationMin: digits(value) })} />
          <View style={row}>
            <Button
              label={stop.costScope === 'person' ? t('cost.person') : t('cost.group')}
              tone="secondary"
              onPress={() => onPatch({ costScope: stop.costScope === 'person' ? 'group' : 'person' })}
            />
            <Button
              label={stop.fixedStart == null ? t('trip.fixTime') : t('trip.unfixTime')}
              tone="secondary"
              onPress={() => onPatch({ fixedStart: stop.fixedStart == null ? (timing?.arrive ?? 480) : null })}
            />
            <Button label={open ? t('stop.less') : t('stop.more')} tone="secondary" onPress={() => setOpen((value) => !value)} />
          </View>
          {stop.fixedStart != null ? (
            <TimeField label={stop.kind === 'lodging' ? t('stop.checkIn') : t('stop.fixedStart')} minutes={stop.fixedStart} onChange={(fixedStart) => onPatch({ fixedStart })} />
          ) : null}
        </>
      ) : null}
      {open && canEdit ? (
        <>
          <Field label={t('stop.name')} value={stop.name} onChangeText={(name) => onPatch({ name })} />
          {stop.kind === 'lodging' ? (
            <TimeField label={t('stop.checkOut')} minutes={stop.checkoutMinutes ?? null} onChange={(checkoutMinutes) => onPatch({ checkoutMinutes })} />
          ) : (
            <>
              <TimeField label={t('stop.opens')} minutes={stop.openMinutes} onChange={(openMinutes) => onPatch({ openMinutes })} />
              <TimeField label={t('stop.closes')} minutes={stop.closeMinutes} onChange={(closeMinutes) => onPatch({ closeMinutes })} />
              <Body>{t('stop.hoursNote')}</Body>
            </>
          )}
          <Field label={t('trip.ticket')} value={stop.bookingCode ?? ''} autoCapitalize="characters" onChangeText={(bookingCode) => onPatch({ bookingCode })} />
          <Field label={t('stop.privateNote')} value={stop.privateNote ?? ''} multiline onChangeText={(privateNote) => onPatch({ privateNote })} />
          <Button label={stop.indoor ? t('stop.indoor') : t('stop.outdoor')} tone="secondary" onPress={() => onPatch({ indoor: !stop.indoor })} />
          {otherDays.map((day) => (
            <Button key={day.id} label={t('stop.moveTo', { date: day.date })} tone="secondary" onPress={() => onMove(day.id)} />
          ))}
        </>
      ) : null}
      <View style={row}>
        {stop.phone ? <Button label={t('stop.call')} tone="secondary" onPress={() => void Linking.openURL(`tel:${stop.phone}`)} /> : null}
        {stop.website ? <Button label={t('stop.website')} tone="secondary" onPress={() => void Linking.openURL(stop.website!)} /> : null}
        {canEdit ? <Button label={`${t('trip.vote')} (${votes})`} tone="secondary" onPress={onVote} /> : null}
        {canEdit ? <Button label={`${t('common.remove')}: ${stop.name}`} tone="secondary" onPress={onRemove} /> : null}
      </View>
    </Card>
  );
}
