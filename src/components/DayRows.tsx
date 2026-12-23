import { useTranslation } from 'react-i18next';

import { tripMetrics } from '@/lib/tripMetrics';
import type { LocaleCode, Trip } from '@/lib/types';

import { StopRow } from './StopRow';
import { Txt } from './ui';

/** Read-only timeline of one day, for samples and shared trips. */
export function DayRows({ trip, index, locale }: { trip: Trip; index: number; locale: LocaleCode }) {
  const { t } = useTranslation();
  const day = trip.days[index];
  const result = tripMetrics(trip).result.days[index];
  return (
    <>
      <Txt weight="700">{t('trip.dayNumber', { number: index + 1 })}</Txt>
      {day.stops.map((stop, position) => {
        const leg = day.legs.find((item) => item.toStopId === day.stops[position + 1]?.id);
        const drive = leg && result?.events.find((event) => event.legId === leg.id);
        return (
          <StopRow
            key={stop.id}
            stop={stop}
            number={position + 1}
            timing={result?.timeline.find((item) => item.stopId === stop.id)}
            leg={leg && { leg, minutes: drive ? drive.to - drive.from : leg.durationMin, transport: trip.transport }}
            locale={locale}
          />
        );
      })}
    </>
  );
}
