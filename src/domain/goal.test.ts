import { describe, expect, it } from 'vitest';
import { describeProgress, measureGoal } from './goal';

const closed = { revenue: 1050, totalExpenses: 780, costPerLitre: 780 / 420, isClosed: true };
const leftover = (target: number) => ({ producerId: 1, kind: 'sobra' as const, target });
const cost = (target: number) => ({ producerId: 1, kind: 'custo' as const, target });
const read = (text: string) => text.replace(/\s/g, ' ');

describe('goal', () => {
  it('says how much is missing to reach the money left over', () => {
    expect(measureGoal(leftover(400), closed)).toMatchObject({ current: 270, isReached: false, gap: 130 });
    expect(read(describeProgress(leftover(400), closed))).toBe('Sobraram R$ 270,00. Para a meta, faltaram R$ 130,00.');
  });

  it('counts a target met exactly', () => {
    expect(measureGoal(leftover(270), closed)).toMatchObject({ isReached: true, share: 1, gap: 0 });
  });

  it('wants the cost of a litre below the target', () => {
    expect(measureGoal(cost(1.86), closed).isReached).toBe(true);
    expect(read(describeProgress(cost(1.8), closed))).toBe('O litro custou R$ 1,86, R$ 0,06 acima da meta.');
  });

  it('does not judge a fortnight that is still running', () => {
    expect(describeProgress(leftover(100), { ...closed, isClosed: false })).toContain('ainda não fechou');
  });

  it('does not call an empty fortnight a success', () => {
    const empty = { revenue: 1050, totalExpenses: 0, costPerLitre: null, isClosed: true };

    expect(measureGoal(leftover(100), empty)).toMatchObject({ current: null, isReached: false, share: 0 });
  });

  it('shows no progress when money is missing', () => {
    const loss = { revenue: 100, totalExpenses: 150, costPerLitre: 3.75, isClosed: true };

    expect(measureGoal(leftover(100), loss).share).toBe(0);
    expect(describeProgress(leftover(100), loss)).toMatch(/^Faltaram/);
  });
});
