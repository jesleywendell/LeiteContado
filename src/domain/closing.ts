import { fortnightOf, type FortnightId } from './fortnight';
import type { Closure, Delivery, Expense } from './types';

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
