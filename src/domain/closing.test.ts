import { describe, expect, it } from 'vitest';
import { fortnightToClose } from './closing';

const delivery = (month: number, day: number) => ({ deliveredAt: new Date(2026, month - 1, day, 6).getTime() });

describe('closing', () => {
  it('picks the oldest open fortnight with milk', () => {
    const deliveries = [delivery(12, 16), delivery(12, 3)];

    expect(fortnightToClose(deliveries, [])).toBe('2026-12-1');
    expect(fortnightToClose(deliveries, [{ fortnightId: '2026-12-1' }])).toBe('2026-12-2');
  });

  it('has nothing to close when everything is closed', () => {
    expect(fortnightToClose([delivery(12, 3)], [{ fortnightId: '2026-12-1' }])).toBeNull();
  });
});
