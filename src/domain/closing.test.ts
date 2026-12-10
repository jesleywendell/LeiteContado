import { describe, expect, it } from 'vitest';
import { forgottenCategories, fortnightToClose, isNearClosing } from './closing';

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

describe('reminder before closing', () => {
  const at = (month: number, day: number) => new Date(2026, month - 1, day, 23, 0).getTime();

  it.each([
    ['2026-12-1', at(12, 9), false],
    ['2026-12-1', at(12, 10), true],
    ['2026-12-1', at(12, 20), true],
    ['2026-12-2', at(12, 25), false],
    ['2026-12-2', at(12, 26), true],
  ])('for %s at %s says %s', (fortnightId, now, expected) => {
    expect(isNearClosing(fortnightId, now)).toBe(expected);
  });

  it('lists what was recorded in the previous fortnight and not in this one', () => {
    const expenses = [
      { category: 'racao' as const, spentAt: at(11, 20) },
      { category: 'energia' as const, spentAt: at(11, 27) },
      { category: 'racao' as const, spentAt: at(12, 2) },
    ];

    expect(forgottenCategories(expenses, '2026-12-1')).toEqual(['energia']);
  });
});
