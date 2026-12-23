import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { formatDate, formatMoney } from '@/lib/format';
import { tripMetrics } from '@/lib/tripMetrics';
import type { LocaleCode, Trip } from '@/lib/types';
import { space } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { KIND_ICONS } from './StopRow';
import { Body, ProgressBar, Txt } from './ui';

const KINDS = ['visit', 'meal', 'rest', 'lodging', 'drive'] as const;

export const spentTotal = (trip: Trip) => (trip.expenses ?? []).reduce((sum, item) => sum + (item.scope === 'person' ? item.amount * trip.partySize : item.amount), 0);

/** Estimated total against the budget. It is never folded away. */
export function CostSummary({ trip, locale }: { trip: Trip; locale: LocaleCode }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const { costs, priced } = tripMetrics(trip);
  const over = costs.overBudget;
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.sm }}>
        <View>
          <Txt size="sm" color={colors.muted}>
            {t('cost.estimated')}
          </Txt>
          <Txt size="xl" weight="700" testID="cost-total">
            {priced ? formatMoney(costs.total, locale) : t('common.unknown')}
          </Txt>
        </View>
        {priced ? (
          <Txt size="sm" color={colors.muted}>
            {t('cost.each', { amount: formatMoney(costs.perPerson, locale) })}
          </Txt>
        ) : null}
      </View>
      {priced ? (
        <>
          <ProgressBar label={t('cost.budget')} value={costs.budget ? costs.total / costs.budget : over ? 1 : 0} tone={over ? 'warning' : 'accent'} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            {over ? <Icon name="warning-outline" size={16} color={colors.warning} /> : null}
            <Txt size="sm" weight={over ? '600' : '400'} color={over ? colors.warning : colors.muted} style={{ flex: 1 }}>
              {t(over ? 'cost.over' : 'cost.left', { amount: formatMoney(Math.abs(costs.difference), locale), budget: formatMoney(costs.budget, locale) })}
            </Txt>
          </View>
        </>
      ) : (
        <Body>
          {t('trip.budget')}: {formatMoney(costs.budget, locale)}
        </Body>
      )}
      {priced && costs.missingLegCosts > 0 ? <Body>{t('cost.missing')}</Body> : null}
    </View>
  );
}

function CostRow({ icon, label, amount, share, color }: { icon?: IconName; label: string; amount: string; share: number; color?: string }) {
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        {icon ? <Icon name={icon} size={18} /> : null}
        <Txt size="sm" style={{ flex: 1 }}>
          {label}
        </Txt>
        <Txt size="sm" weight="600">
          {amount}
        </Txt>
      </View>
      <ProgressBar value={share} color={color} label={label} />
    </View>
  );
}

export function CostPanel({ trip, locale }: { trip: Trip; locale: LocaleCode }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const { costs } = tripMetrics(trip);
  const max = Math.max(1, ...Object.values(costs.byKind));
  const maxDay = Math.max(1, ...costs.byDay.map((day) => day.total));
  return (
    <>
      <Txt size="sm" weight="700">
        {t('cost.byKind')}
      </Txt>
      {KINDS.map((kind, index) => (
        <CostRow
          key={kind}
          icon={KIND_ICONS[kind]}
          label={kind === 'drive' ? t('cost.drive') : t(`stop.${kind}`)}
          amount={formatMoney(costs.byKind[kind], locale)}
          share={costs.byKind[kind] / max}
          color={colors.shades[index]}
        />
      ))}
      <Txt size="sm" weight="700" style={{ marginTop: space.sm }}>
        {t('cost.byDay')}
      </Txt>
      {costs.byDay.map((day, index) => (
        <CostRow
          key={day.dayId}
          label={[t('trip.dayNumber', { number: index + 1 }), formatDate(day.date, locale)].filter(Boolean).join(' · ')}
          amount={formatMoney(day.total, locale)}
          share={day.total / maxDay}
        />
      ))}
      {trip.expenses?.length ? (
        <Txt size="sm">
          {t('cost.actual')}: {formatMoney(spentTotal(trip), locale)}
        </Txt>
      ) : null}
    </>
  );
}
