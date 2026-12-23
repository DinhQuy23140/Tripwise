import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatDate, formatMoney } from '@/lib/format';
import { splitExpenses } from '@/lib/split';
import { tripMetrics } from '@/lib/tripMetrics';
import type { Expense, LocaleCode, Trip } from '@/lib/types';
import { space } from '@/theme/tokens';

import { spentTotal } from './CostPanel';
import { Disclosure } from './Disclosure';
import { KIND_ICONS } from './StopRow';
import { showToast } from './Toast';
import { Body, Button, Card, Chip, Field, IconButton, ListRow, MoneyField, Stats, Title, Txt, Wrap } from './ui';

const KINDS: Expense['kind'][] = ['visit', 'meal', 'rest', 'lodging', 'drive', 'other'];

export function ExpensePanel({ trip, dayId, locale, canEdit, onChange }: { trip: Trip; dayId: string; locale: LocaleCode; canEdit: boolean; onChange: (patch: Partial<Trip>) => void }) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<Expense['kind']>('other');
  const [day, setDay] = useState(dayId);
  const [paidBy, setPaidBy] = useState<string | null>(null);
  const [person, setPerson] = useState('');
  const people = trip.people ?? [];
  const expenses = trip.expenses ?? [];
  const actual = spentTotal(trip);
  const { costs, priced } = tripMetrics(trip);
  const { transfers, unassigned } = splitExpenses(people, expenses);
  const kindLabel = (value: Expense['kind']) => (value === 'drive' ? t('cost.drive') : value === 'other' ? t('expense.other') : t(`stop.${value}`));
  const value = Number(amount);

  function add() {
    const entry: Expense = { id: `exp-${Date.now()}`, label: label.trim() || kindLabel(kind), amount: value, scope: 'group', kind, dayId: day, ...(paidBy ? { paidBy } : {}) };
    onChange({ expenses: [...expenses, entry] });
    setAmount('');
    setLabel('');
    showToast(t('expense.added'));
  }

  return (
    <>
      <Card>
        <Title>{t('expense.title')}</Title>
        {expenses.length ? (
          <Stats
            items={[
              { label: t('cost.actual'), value: formatMoney(actual, locale) },
              { label: t('cost.estimated'), value: priced ? formatMoney(costs.total, locale) : t('common.unknown') },
            ]}
          />
        ) : null}
        <View>
          {expenses.map((item, index) => (
            <ListRow
              key={item.id}
              icon={KIND_ICONS[item.kind]}
              title={item.label}
              sub={[formatMoney(item.amount, locale), kindLabel(item.kind), item.paidBy].filter(Boolean).join(' · ')}
              last={index === expenses.length - 1}
              right={
                canEdit ? (
                  <IconButton
                    icon="trash-outline"
                    label={`${t('common.remove')}: ${item.label}`}
                    onPress={() => {
                      onChange({ expenses: expenses.filter((entry) => entry.id !== item.id) });
                      showToast(t('stop.removed', { name: item.label }), { action: { label: t('trip.undo'), onPress: () => onChange({ expenses }) } });
                    }}
                  />
                ) : null
              }
            />
          ))}
        </View>
        {expenses.length ? null : <Body>{t('expense.empty')}</Body>}
        {canEdit ? (
          <Disclosure id={`expense-add-${trip.id}`} title={t('expense.add')} initial={!expenses.length}>
            <MoneyField label={t('trip.expense')} value={amount} onChangeText={setAmount} next />
            <Field label={t('expense.label')} value={label} onChangeText={setLabel} />
            <Txt size="sm" weight="600">
              {t('expense.kind')}
            </Txt>
            <Wrap label={t('expense.kind')}>
              {KINDS.map((item) => (
                <Chip key={item} icon={KIND_ICONS[item]} label={kindLabel(item)} selected={kind === item} onPress={() => setKind(item)} />
              ))}
            </Wrap>
            {trip.days.length > 1 ? (
              <Wrap label={t('sim.day')}>
                {trip.days.map((item, index) => (
                  <Chip key={item.id} label={[t('trip.dayNumber', { number: index + 1 }), formatDate(item.date, locale)].filter(Boolean).join(' · ')} selected={day === item.id} onPress={() => setDay(item.id)} />
                ))}
              </Wrap>
            ) : null}
            {people.length ? (
              <>
                <Txt size="sm" weight="600">
                  {t('expense.paidBy')}
                </Txt>
                <Wrap label={t('expense.paidBy')}>
                  {people.map((name) => (
                    <Chip key={name} label={name} selected={paidBy === name} onPress={() => setPaidBy(paidBy === name ? null : name)} />
                  ))}
                </Wrap>
              </>
            ) : null}
            <Button icon="add" label={t('expense.save')} disabled={!(value > 0)} onPress={add} />
          </Disclosure>
        ) : null}
      </Card>
      <Card>
        <Title>{t('expense.people')}</Title>
        {people.length ? <Txt>{people.join(', ')}</Txt> : <Body>{t('expense.peopleEmpty')}</Body>}
        {canEdit ? (
          <View style={{ gap: space.sm }}>
            <Field label={t('expense.person')} value={person} onChangeText={setPerson} autoCapitalize="words" />
            <Button
              icon="add"
              label={t('expense.addPerson')}
              tone="secondary"
              disabled={!person.trim() || people.includes(person.trim())}
              onPress={() => {
                onChange({ people: [...people, person.trim()] });
                setPerson('');
              }}
            />
          </View>
        ) : null}
        {transfers.length ? (
          <View>
            <Txt weight="600">{t('expense.settle')}</Txt>
            {transfers.map((item, index) => (
              <ListRow key={`${item.from}-${item.to}`} icon="swap-horizontal-outline" title={`${item.from} → ${item.to}`} sub={formatMoney(item.amount, locale)} last={index === transfers.length - 1} />
            ))}
          </View>
        ) : null}
        {people.length && unassigned > 0 ? (
          <Body>
            {t('expense.unassigned')}: {formatMoney(unassigned, locale)}
          </Body>
        ) : null}
      </Card>
    </>
  );
}
