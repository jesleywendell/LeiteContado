import { recentMonths, type MonthId } from './month';
import { totalsByMonth, type CategoryTotals, type Spending } from './totals';

/** How far back each sync reaches: the months it sends are replaced on the server. */
export const SYNC_WINDOW_MONTHS = 12;

export type MonthlyTotals = { month: MonthId; totals: CategoryTotals };

/** One entry per month of the window, empty ones too: a month that was emptied must be emptied there as well. */
export function buildMonthlyTotals(expenses: readonly Spending[], now: number): MonthlyTotals[] {
  const recorded = totalsByMonth(expenses);
  return recentMonths(now, SYNC_WINDOW_MONTHS).map((month) => ({ month, totals: recorded[month] ?? {} }));
}

/** Two payloads with the same digest say the same thing: what was sent last needs no new sync. */
export function digestOf(months: readonly MonthlyTotals[]): string {
  return JSON.stringify(
    months.map(({ month, totals }) => [month, Object.entries(totals).sort(([a], [b]) => a.localeCompare(b))]),
  );
}
