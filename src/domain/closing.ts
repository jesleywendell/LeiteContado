import { fortnightOf, fortnightRange, previousFortnight, type FortnightId } from './fortnight';
import { CATEGORY_IDS, type CategoryId, type Closure, type Delivery, type Expense } from './types';

/** In the last days of a fortnight, there is still time to remember what was not recorded. */
export const REMINDER_DAYS = 5;

const DAY_MS = 86_400_000;

export function isNearClosing(fortnightId: FortnightId, now: number): boolean {
  const today = new Date(now).setHours(0, 0, 0, 0);
  const daysAfterToday = Math.round((fortnightRange(fortnightId).end.getTime() - today) / DAY_MS) - 1;
  return daysAfterToday <= REMINDER_DAYS;
}

/** What one producer recorded in the previous fortnight and not yet in this one. */
export function forgottenCategories(
  expenses: readonly Pick<Expense, 'category' | 'spentAt'>[],
  fortnightId: FortnightId,
): CategoryId[] {
  const recordedIn = (id: FortnightId) =>
    new Set(expenses.filter(({ spentAt }) => fortnightOf(spentAt) === id).map(({ category }) => category));
  const before = recordedIn(previousFortnight(fortnightId));
  const now = recordedIn(fortnightId);
  return CATEGORY_IDS.filter((category) => before.has(category) && !now.has(category));
}

/**
 * The oldest fortnight that has milk and is still open: on the 16th, the one that
 * just ended is closed before the one that just started. Null when all are closed.
 */
export function fortnightToClose(
  deliveries: readonly Pick<Delivery, 'deliveredAt'>[],
  closures: readonly Pick<Closure, 'fortnightId'>[],
): FortnightId | null {
  const closed = new Set(closures.map((closure) => closure.fortnightId));
  const open = deliveries.map((delivery) => fortnightOf(delivery.deliveredAt)).filter((id) => !closed.has(id));
  return open.sort()[0] ?? null;
}

/** Boletins and the panel open on the latest payment, or on the running fortnight before any. */
export function latestPayment(closures: readonly Pick<Closure, 'fortnightId'>[], now: number): FortnightId {
  return closures.map((closure) => closure.fortnightId).sort().at(-1) ?? fortnightOf(now);
}

/** Every fortnight that has something to show, newest first. */
export function listFortnights(
  deliveries: readonly Pick<Delivery, 'deliveredAt'>[],
  expenses: readonly Pick<Expense, 'spentAt'>[],
  now: number,
): FortnightId[] {
  const moments = [now, ...deliveries.map((d) => d.deliveredAt), ...expenses.map((e) => e.spentAt)];
  return [...new Set(moments.map(fortnightOf))].sort().reverse();
}
