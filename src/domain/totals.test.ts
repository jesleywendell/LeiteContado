import { describe, expect, it } from 'vitest';
import { sumOf, totalsByMonth } from './totals';

const at = (month: number, day: number) => new Date(2026, month - 1, day, 12).getTime();

describe('totals', () => {
  it('adds each category within its own month', () => {
    const totals = totalsByMonth([
      { amount: 270, category: 'racao', spentAt: at(11, 2) },
      { amount: 270, category: 'racao', spentAt: at(11, 20) },
      { amount: 80, category: 'sal-mineral', spentAt: at(11, 3) },
      { amount: 100, category: 'energia', spentAt: at(12, 1) },
    ]);

    expect(totals).toEqual({
      '2026-11': { racao: 540, 'sal-mineral': 80 },
      '2026-12': { energia: 100 },
    });
  });

  it('adds in cents, so ten dimes make exactly one real', () => {
    const dimes = Array.from({ length: 10 }, () => ({ amount: 0.1, category: 'outros' as const, spentAt: at(11, 5) }));

    expect(totalsByMonth(dimes)['2026-11']).toEqual({ outros: 1 });
    expect(sumOf({ racao: 0.1, energia: 0.2 })).toBe(0.3);
  });

  it('has nothing for a month with no expense', () => {
    expect(totalsByMonth([])).toEqual({});
    expect(sumOf({})).toBe(0);
  });
});
