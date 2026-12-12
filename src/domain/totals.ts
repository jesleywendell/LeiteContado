import { monthOf, type MonthId } from './month';
import type { CategoryId, Expense } from './types';

/** Reais spent per category in one month. A category with nothing spent is absent. */
export type CategoryTotals = Partial<Record<CategoryId, number>>;

/** What the totals need to know about an expense. */
export type Spending = Pick<Expense, 'amount' | 'category' | 'spentAt'>;

const toCents = (reais: number): number => Math.round(reais * 100);

/** Sums in cents, so that adding 0,10 ten times gives exactly 1,00. */
export function sumOf(totals: CategoryTotals): number {
  return Object.values(totals).reduce((cents, reais) => cents + toCents(reais), 0) / 100;
}

export function totalsByMonth(expenses: readonly Spending[]): Record<MonthId, CategoryTotals> {
  const cents: Record<MonthId, Partial<Record<CategoryId, number>>> = {};
  for (const { amount, category, spentAt } of expenses) {
    const month = monthOf(spentAt);
    const totals = (cents[month] ??= {});
    totals[category] = (totals[category] ?? 0) + toCents(amount);
  }

  return Object.fromEntries(
    Object.entries(cents).map(([month, totals]) => [
      month,
      Object.fromEntries(Object.entries(totals).map(([category, value]) => [category, value / 100])),
    ]),
  );
}
