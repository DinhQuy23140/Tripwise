import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { summarizeCosts } from '@/lib/costs';
import { formatMoney } from '@/lib/format';
import type { LocaleCode, Trip } from '@/lib/types';

import { Body, Card } from './ui';

export function CostPanel({ trip, locale }: { trip: Trip; locale: LocaleCode }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const costs = summarizeCosts(trip);
  const max = Math.max(1, ...Object.values(costs.byKind));
  const maxDay = Math.max(1, ...costs.byDay.map((day) => day.total));
  const kinds = [
    ['visit', colors.visit],
    ['meal', colors.meal],
    ['rest', colors.rest],
    ['lodging', colors.lodging],
    ['drive', colors.secondaryAccent],
  ] as const;

  return (
    <Card>
      <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{t('cost.total')}</Text>
      <Body>
        {formatMoney(costs.total, locale)} · {t('cost.perPerson')}: {formatMoney(costs.perPerson, locale)}
      </Body>
      <Body>
        {t('cost.budget')}: {formatMoney(costs.budget, locale)}
      </Body>
      <Body>
        {t('cost.difference')}: {formatMoney(costs.difference, locale)} ({costs.differencePercent}%)
      </Body>
      <Body>{costs.overBudget ? t('warn.OVER_BUDGET') : t('cost.within')}</Body>
      {costs.missingLegCosts > 0 ? <Body>{t('cost.missing')}</Body> : null}
      <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{t('cost.byKind')}</Text>
      {kinds.map(([kind, color]) => (
        <View key={kind} style={{ gap: 4 }}>
          <Body>
            {kind === 'drive' ? t('cost.drive') : t(`stop.${kind}`)}: {formatMoney(costs.byKind[kind], locale)}
          </Body>
          <View style={{ height: 8, backgroundColor: colors.surfaceSecondary, borderRadius: 8 }}>
            <View style={{ width: `${Math.round((costs.byKind[kind] / max) * 100)}%`, height: 8, backgroundColor: color, borderRadius: 8 }} />
          </View>
        </View>
      ))}
      <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{t('cost.byDay')}</Text>
      {costs.byDay.map((day, index) => (
        <View key={day.dayId} style={{ gap: 4 }}>
          <Body>
            {day.date || `${t('sim.day')} ${index + 1}`}: {formatMoney(day.total, locale)}
          </Body>
          <View style={{ height: 8, backgroundColor: colors.surfaceSecondary, borderRadius: 8 }}>
            <View style={{ width: `${Math.round((day.total / maxDay) * 100)}%`, height: 8, backgroundColor: colors.primary, borderRadius: 8 }} />
          </View>
        </View>
      ))}
      {(trip.expenses ?? []).length > 0 ? (
        <Body>
          {t('cost.actual')}:{' '}
          {formatMoney(
            (trip.expenses ?? []).reduce((sum, item) => sum + (item.scope === 'person' ? item.amount * trip.partySize : item.amount), 0),
            locale,
          )}
        </Body>
      ) : null}
    </Card>
  );
}
