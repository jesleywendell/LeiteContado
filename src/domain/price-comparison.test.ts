import { describe, expect, it } from 'vitest';
import { comparePrice } from './price-comparison';
import type { Expense } from './types';

function ration(id: number, quantity: number | null, amount: number, changes: Partial<Expense> = {}): Expense {
  return {
    id,
    producerId: 1,
    item: 'Ração',
    quantity,
    unit: 'sacos',
    amount,
    category: 'racao',
    spentAt: id,
    photo: null,
    ...changes,
  };
}

describe('comparePrice', () => {
  const before = ration(1, 3, 270);

  it('measures how much more this purchase cost', () => {
    expect(comparePrice(ration(2, 5, 600, { unit: 'saco' }), [before])).toEqual({
      direction: 'subiu',
      unit: 'saco',
      unitPrice: 120,
      previousUnitPrice: 90,
      difference: 150,
    });
  });

  it('reports a cheaper purchase', () => {
    expect(comparePrice(ration(2, 2, 150), [before])).toMatchObject({ direction: 'caiu', difference: 30 });
  });

  it('speaks up at exactly 10% and stays quiet below it', () => {
    expect(comparePrice(ration(2, 1, 99), [before])?.direction).toBe('subiu');
    expect(comparePrice(ration(2, 1, 98), [before])).toBeNull();
  });

  it('compares with the most recent earlier purchase only', () => {
    const history = [before, ration(2, 1, 130), ration(4, 1, 50)];

    expect(comparePrice(ration(3, 1, 100), history)?.previousUnitPrice).toBe(130);
  });

  it.each([
    ['another producer', ration(1, 3, 270, { producerId: 2 })],
    ['another item', ration(1, 3, 270, { item: 'Farelo de milho' })],
    ['another unit', ration(1, 3, 270, { unit: 'quilos' })],
    ['no quantity', ration(1, null, 270)],
  ])('does not compare with %s', (_, other) => {
    expect(comparePrice(ration(2, 5, 600), [other])).toBeNull();
  });

  it('does not guess without the quantity of this purchase', () => {
    expect(comparePrice(ration(2, null, 600), [before])).toBeNull();
  });
});
