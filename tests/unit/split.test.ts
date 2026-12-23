import { toPublicTrip } from '@/lib/privacy';
import { splitExpenses } from '@/lib/split';
import type { Expense } from '@/lib/types';

import { sampleTrip } from '../fixtures/sample';

const expense = (amount: number, paidBy?: string, scope: Expense['scope'] = 'group'): Expense => ({ id: `${amount}-${paidBy}`, label: 'x', amount, scope, kind: 'other', dayId: 'day-1', paidBy });

test('settles a shared bill and keeps the balance at zero', () => {
  const result = splitExpenses(['An', 'Binh', 'Chi'], [expense(100000, 'An'), expense(50000)]);
  expect(result.balances.reduce((sum, item) => sum + item.net, 0)).toBe(0);
  expect(result.transfers.every((item) => item.to === 'An')).toBe(true);
  expect(result.transfers.reduce((sum, item) => sum + item.amount, 0)).toBe(66666);
  expect(result.unassigned).toBe(50000);
});

test('per-person expenses count once for each person', () => {
  expect(splitExpenses(['An', 'Binh'], [expense(30000, 'An', 'person')]).transfers).toEqual([{ from: 'Binh', to: 'An', amount: 30000 }]);
});

test('shared copies carry no names, expenses or share id', () => {
  const shared = toPublicTrip({ ...sampleTrip(), people: ['An'], shareId: 'share-x', expenses: [expense(1, 'An')] });
  expect(JSON.stringify(shared)).not.toMatch(/"An"|share-x/);
  expect(shared.expenses).toEqual([]);
});
