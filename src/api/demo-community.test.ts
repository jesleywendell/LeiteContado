import { describe, expect, it } from 'vitest';
import { demoCommunityMonths, demoNeighbours } from './demo-community';

const MID_MONTH = new Date(2026, 11, 15, 10).getTime();

describe('fictitious community', () => {
  it('has seven neighbours with three months each, the running one included', () => {
    const neighbours = demoNeighbours(MID_MONTH);

    expect(neighbours).toHaveLength(7);
    expect(neighbours.every((months) => months.map(({ month }) => month).join() === '2026-10,2026-11,2026-12')).toBe(true);
  });

  it('spends only part of the running month, in proportion to the days gone by', () => {
    const [first] = demoNeighbours(MID_MONTH);
    const full = first?.[1]?.totals.racao ?? 0;
    const running = first?.[2]?.totals.racao ?? 0;

    expect(running).toBeGreaterThan(0);
    expect(running).toBeLessThan(full);
  });

  it('averages the seven for the phone to show before any sync', () => {
    const months = demoCommunityMonths(MID_MONTH);

    expect(Object.keys(months)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(months['2026-11']).toMatchObject({ others: 7 });
    expect(months['2026-11']?.average.racao).toBeGreaterThan(400);
    expect(months['2026-11']?.average.racao).toBeLessThan(700);
  });
});
