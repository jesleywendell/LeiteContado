import { fortnightOf, type FortnightId } from './fortnight';
import type { Closure, Delivery } from './types';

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
