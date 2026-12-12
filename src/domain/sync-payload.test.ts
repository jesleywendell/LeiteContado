import { describe, expect, it } from 'vitest';
import { buildMonthlyTotals, digestOf, SYNC_WINDOW_MONTHS } from './sync-payload';
import type { Expense } from './types';

const NOW = new Date(2026, 11, 12, 10).getTime();
const expense = (partial: Partial<Expense>): Expense => ({
  id: 1,
  item: 'Ração',
  quantity: null,
  unit: null,
  amount: 100,
  category: 'racao',
  spentAt: new Date(2026, 10, 5, 12).getTime(),
  ...partial,
});

describe('monthly totals to send', () => {
  it('covers every month of the window, oldest first, empty ones too', () => {
    const months = buildMonthlyTotals([expense({})], NOW);

    expect(months).toHaveLength(SYNC_WINDOW_MONTHS);
    expect(months[0]).toEqual({ month: '2026-01', totals: {} });
    expect(months.at(-2)).toEqual({ month: '2026-11', totals: { racao: 100 } });
    expect(months.at(-1)).toEqual({ month: '2026-12', totals: {} });
  });

  it('leaves out what is older than the window: the server keeps it as it was', () => {
    const months = buildMonthlyTotals([expense({ spentAt: new Date(2025, 5, 1).getTime() })], NOW);

    expect(months.every(({ totals }) => Object.keys(totals).length === 0)).toBe(true);
  });

  it('sends only what is spent, never what was bought or when', () => {
    const [month] = buildMonthlyTotals([expense({ item: 'Farelo do seu João', quantity: 3 })], NOW).slice(-2);

    expect(JSON.stringify(month)).toBe('{"month":"2026-11","totals":{"racao":100}}');
  });
});

describe('digest', () => {
  const sent = buildMonthlyTotals([expense({})], NOW);

  it('is the same for the same totals, whatever the order they were added in', () => {
    const reordered = buildMonthlyTotals([expense({ id: 2, category: 'energia', amount: 50 }), expense({})], NOW);
    const other = buildMonthlyTotals([expense({}), expense({ id: 2, category: 'energia', amount: 50 })], NOW);

    expect(digestOf(reordered)).toBe(digestOf(other));
  });

  it('changes when an expense is added or removed', () => {
    const added = buildMonthlyTotals([expense({}), expense({ id: 2, amount: 1 })], NOW);
    const removed = buildMonthlyTotals([], NOW);

    expect(digestOf(added)).not.toBe(digestOf(sent));
    expect(digestOf(removed)).not.toBe(digestOf(sent));
  });
});
