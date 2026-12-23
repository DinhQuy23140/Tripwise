import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { stopImage } from '@/lib/covers';
import { formatDate } from '@/lib/format';
import { pickPicture } from '@/lib/pickPicture';
import type { LocaleCode, Stop, TimelineItem, TripDay } from '@/lib/types';
import { radius, space } from '@/theme/tokens';

import { Disclosure } from './Disclosure';
import { FieldRow } from './FieldRow';
import { TimeField } from './PickerField';
import { showToast } from './Toast';
import { Body, Button, Chip, Field, MoneyField, Segmented, Txt, Wrap } from './ui';

const digits = (value: string) => Number(value.replace(/\D/g, '')) || 0;

/** Everything about one stop, opened from its row. Changes apply as they are typed. */
export function StopEditor({
  stop,
  timing,
  position,
  count,
  otherDays,
  votes,
  locale,
  onPatch,
  onRemove,
  onMove,
  onShift,
  onVote,
}: {
  stop: Stop;
  timing: TimelineItem | undefined;
  position: number;
  count: number;
  otherDays: { day: TripDay; number: number }[];
  votes: number;
  locale: LocaleCode;
  onPatch: (patch: Partial<Stop>) => void;
  onRemove: () => void;
  onMove: (dayId: string) => void;
  onShift: (to: number) => void;
  onVote: () => void;
}) {
  const { t } = useTranslation();
  const lodging = stop.kind === 'lodging';
  return (
    <>
      <Field label={t('stop.name')} value={stop.name} onChangeText={(name) => onPatch({ name })} next />
      <FieldRow>
        <MoneyField label={t('stop.cost')} value={stop.costUnset ? '' : String(stop.cost)} placeholder={t('stop.noPrice')} onChangeText={(value) => onPatch(value ? { cost: digits(value), costUnset: undefined } : { cost: 0, costUnset: true })} next />
        <Field label={t('trip.duration')} value={String(stop.durationMin)} suffix={t('time.minutes')} keyboardType="number-pad" onChangeText={(value) => onPatch({ durationMin: digits(value) })} />
      </FieldRow>
      <Segmented
        label={t('stop.cost')}
        value={stop.costScope}
        options={[
          { value: 'person', label: t('cost.person') },
          { value: 'group', label: t('cost.group') },
        ]}
        onChange={(costScope) => onPatch({ costScope })}
      />
      {stop.fixedStart != null ? <TimeField label={lodging ? t('stop.checkIn') : t('stop.fixedStart')} minutes={stop.fixedStart} onChange={(fixedStart) => onPatch({ fixedStart })} /> : null}
      <Button
        icon={stop.fixedStart == null ? 'pin-outline' : 'close'}
        label={stop.fixedStart == null ? t('trip.fixTime') : t('trip.unfixTime')}
        tone="secondary"
        onPress={() => onPatch({ fixedStart: stop.fixedStart == null ? (timing?.arrive ?? 480) : null })}
      />
      <FieldRow>
        <Button icon="arrow-up" label={t('trip.moveUp')} tone="secondary" disabled={position === 0} onPress={() => onShift(position - 1)} />
        <Button icon="arrow-down" label={t('trip.moveDown')} tone="secondary" disabled={position === count - 1} onPress={() => onShift(position + 1)} />
      </FieldRow>
      {otherDays.length ? (
        <View style={{ gap: space.sm }}>
          <Txt size="sm" weight="600">
            {t('trip.moveDay')}
          </Txt>
          <Wrap label={t('trip.moveDay')}>
            {otherDays.map(({ day, number }) => (
              <Chip key={day.id} label={[t('trip.dayNumber', { number }), formatDate(day.date, locale)].filter(Boolean).join(' · ')} selected={false} onPress={() => onMove(day.id)} />
            ))}
          </Wrap>
        </View>
      ) : null}
      <View>
        <Disclosure id="stop-more" title={t('stop.more')} summary={t('stop.moreSummary')}>
          {lodging ? (
            <TimeField label={t('stop.checkOut')} minutes={stop.checkoutMinutes ?? null} onChange={(checkoutMinutes) => onPatch({ checkoutMinutes })} />
          ) : (
            <>
              <FieldRow>
                <TimeField label={t('stop.opens')} minutes={stop.openMinutes} onChange={(openMinutes) => onPatch({ openMinutes })} />
                <TimeField label={t('stop.closes')} minutes={stop.closeMinutes} onChange={(closeMinutes) => onPatch({ closeMinutes })} />
              </FieldRow>
              <Body>{t('stop.hoursNote')}</Body>
            </>
          )}
          <Field label={t('trip.ticket')} value={stop.bookingCode ?? ''} autoCapitalize="characters" onChangeText={(bookingCode) => onPatch({ bookingCode })} next />
          <Field label={t('stop.privateNote')} value={stop.privateNote ?? ''} multiline onChangeText={(privateNote) => onPatch({ privateNote })} />
          <Segmented
            label={t('stop.place')}
            value={stop.indoor ? 'in' : 'out'}
            options={[
              { value: 'in', label: t('stop.indoor') },
              { value: 'out', label: t('stop.outdoor') },
            ]}
            onChange={(value) => onPatch({ indoor: value === 'in' })}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Image source={stopImage(stop)} style={{ width: 72, height: 72, borderRadius: radius.md }} contentFit="cover" aria-hidden />
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              <Button
                icon="image-outline"
                label={t('stop.photo')}
                tone="ghost"
                onPress={() =>
                  pickPicture(240, 240).then(
                    (photo) => photo && onPatch({ photo }),
                    () => showToast(t('ticket.failed'), { failed: true }),
                  )
                }
              />
              {stop.photo ? <Button icon="trash-outline" label={t('stop.photoRemove')} tone="ghost" onPress={() => onPatch({ photo: undefined })} /> : null}
            </View>
          </View>
        </Disclosure>
      </View>
      <Wrap>
        {stop.phone ? <Button icon="call-outline" label={t('stop.call')} tone="secondary" onPress={() => void Linking.openURL(`tel:${stop.phone}`)} /> : null}
        {stop.website ? <Button icon="globe-outline" label={t('stop.website')} tone="secondary" onPress={() => void Linking.openURL(stop.website!)} /> : null}
        <Button icon="thumbs-up-outline" label={`${t('trip.vote')} (${votes})`} tone="secondary" onPress={onVote} />
        <Button icon="trash-outline" label={t('stop.remove')} tone="danger" onPress={onRemove} />
      </Wrap>
    </>
  );
}
