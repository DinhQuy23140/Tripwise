import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { summarizeCosts } from '@/lib/costs';
import { formatMoney } from '@/lib/format';
import { splitExpenses } from '@/lib/split';
import type { Expense, LocaleCode, Trip } from '@/lib/types';

import { Body, Button, Card, Field } from './ui';

const KINDS: Expense['kind'][] = ['visit', 'meal', 'rest', 'lodging', 'drive', 'other'];

export function ExpensePanel({ trip, dayId, locale, canEdit, onChange }: { trip: Trip; dayId: string; locale: LocaleCode; canEdit: boolean; onChange: (patch: Partial<Trip>) => void }) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<Expense['kind']>('other');
  const [paidBy, setPaidBy] = useState<string | null>(null);
  const [person, setPerson] = useState('');
  const people = trip.people ?? [];
  const expenses = trip.expenses ?? [];
  const actual = expenses.reduce((sum, item) => sum + (item.scope === 'person' ? item.amount * trip.partySize : item.amount), 0);
  const planned = summarizeCosts(trip).total;
  const { transfers, unassigned } = splitExpenses(people, expenses);
  const kindLabel = (value: Expense['kind']) => (value === 'drive' ? t('cost.drive') : value === 'other' ? t('expense.other') : t(`stop.${value}`));
  const value = Number(amount.replace(/\D/g, ''));
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;
  const heading = { color: colors.textPrimary, fontWeight: '700' } as const;

  return (
    <Card>
      <Text style={heading}>{t('expense.title')}</Text>
      {canEdit ? (
        <>
          <Field label={t('trip.expense')} value={amount} keyboardType="numeric" onChangeText={setAmount} />
          <Field label={t('expense.label')} value={label} onChangeText={setLabel} />
          <View style={row}>
            {KINDS.map((item) => (
              <Button key={item} label={`${t('expense.kind')}: ${kindLabel(item)}`} tone={kind === item ? 'primary' : 'secondary'} onPress={() => setKind(item)} />
            ))}
          </View>
          {people.length ? <Body>{t('expense.paidBy')}</Body> : null}
          <View style={row}>
            {people.map((name) => (
              <Button key={name} label={name} tone={paidBy === name ? 'primary' : 'secondary'} onPress={() => setPaidBy(paidBy === name ? null : name)} />
            ))}
          </View>
          <Button
            label={`+ ${t('trip.expense')}`}
            tone="secondary"
            disabled={!(value > 0)}
            onPress={() => {
              const entry: Expense = { id: `exp-${Date.now()}`, label: label.trim() || kindLabel(kind), amount: value, scope: 'group', kind, dayId, ...(paidBy ? { paidBy } : {}) };
              onChange({ expenses: [...expenses, entry] });
              setAmount('');
              setLabel('');
            }}
          />
          <Field label={t('expense.person')} value={person} onChangeText={setPerson} />
          <Button
            label={t('expense.addPerson')}
            tone="secondary"
            disabled={!person.trim() || people.includes(person.trim())}
            onPress={() => {
              onChange({ people: [...people, person.trim()] });
              setPerson('');
            }}
          />
        </>
      ) : null}
      {expenses.map((item) => (
        <View key={item.id} style={{ gap: 4 }}>
          <Body>
            {item.label} · {kindLabel(item.kind)} · {formatMoney(item.amount, locale)}
            {item.paidBy ? ` · ${item.paidBy}` : ''}
          </Body>
          {canEdit ? <Button label={`${t('common.remove')}: ${item.label}`} tone="secondary" onPress={() => onChange({ expenses: expenses.filter((entry) => entry.id !== item.id) })} /> : null}
        </View>
      ))}
      {expenses.length ? (
        <Body>
          {t('expense.compare')}: {formatMoney(actual, locale)} / {formatMoney(planned, locale)} ({formatMoney(actual - planned, locale)})
        </Body>
      ) : null}
      {transfers.length ? <Text style={heading}>{t('expense.settle')}</Text> : null}
      {transfers.map((item) => (
        <Body key={`${item.from}-${item.to}`}>
          {item.from} → {item.to}: {formatMoney(item.amount, locale)}
        </Body>
      ))}
      {people.length && unassigned > 0 ? (
        <Body>
          {t('expense.unassigned')}: {formatMoney(unassigned, locale)}
        </Body>
      ) : null}
    </Card>
  );
}
