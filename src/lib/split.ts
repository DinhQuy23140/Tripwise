import type { Expense } from './types';

export type Balance = { name: string; paid: number; net: number };
export type Transfer = { from: string; to: string; amount: number };

/** Splits every expense with a known payer evenly. A positive `net` means the group owes that person. */
export function splitExpenses(people: string[], expenses: Expense[]): { balances: Balance[]; transfers: Transfer[]; unassigned: number } {
  const amountOf = (item: Expense) => (item.scope === 'person' ? item.amount * people.length : item.amount);
  const known = expenses.filter((item) => item.paidBy && people.includes(item.paidBy));
  const unassigned = expenses.filter((item) => !known.includes(item)).reduce((sum, item) => sum + item.amount, 0);
  const total = known.reduce((sum, item) => sum + amountOf(item), 0);
  const base = people.length ? Math.floor(total / people.length) : 0;
  let extra = total - base * people.length;
  const balances = people.map((name) => {
    const paid = known.filter((item) => item.paidBy === name).reduce((sum, item) => sum + amountOf(item), 0);
    // Whole-dong leftovers go to the first people, so the balances always add up to zero.
    const share = base + (extra > 0 ? 1 : 0);
    extra -= 1;
    return { name, paid, net: paid - share };
  });
  const debtors = balances.filter((item) => item.net < 0).map((item) => ({ name: item.name, left: -item.net }));
  const creditors = balances.filter((item) => item.net > 0).map((item) => ({ name: item.name, left: item.net }));
  const transfers: Transfer[] = [];
  while (debtors.length && creditors.length) {
    const amount = Math.min(debtors[0].left, creditors[0].left);
    transfers.push({ from: debtors[0].name, to: creditors[0].name, amount });
    debtors[0].left -= amount;
    creditors[0].left -= amount;
    if (debtors[0].left === 0) debtors.shift();
    if (creditors[0].left === 0) creditors.shift();
  }
  return { balances, transfers, unassigned };
}
