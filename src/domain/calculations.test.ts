import { describe, expect, it } from 'vitest';
import {
  classifyMargin,
  computeCostPerLitre,
  computeMarginPerLitre,
  computeRevenue,
  sumByCategory,
} from './calculations';

const THRESHOLDS = { greenMarginRatio: 0.2, yellowMarginRatio: 0 };

describe('calculations', () => {
  it('multiplies litres by price to get the revenue', () => {
    expect(computeRevenue(420, 2.5)).toBe(1050);
  });

  it('divides the expenses by the litres to get the cost per litre', () => {
    expect(computeCostPerLitre(780, 420)).toBeCloseTo(1.857, 3);
  });

  it('has no cost per litre without milk', () => {
    expect(computeCostPerLitre(780, 0)).toBeNull();
  });

  it('subtracts the cost from the price to get the margin', () => {
    expect(computeMarginPerLitre(2.5, 1.857)).toBeCloseTo(0.643, 3);
  });

  describe('traffic light', () => {
    it.each([
      [0.9, 'verde'],
      [0.5, 'verde'],
      [0.49, 'amarelo'],
      [0, 'amarelo'],
      [-0.01, 'vermelho'],
    ] as const)('classifies a margin of %s on a price of 2.50 as %s', (margin, status) => {
      expect(classifyMargin(margin, 2.5, THRESHOLDS)).toBe(status);
    });

    it('treats a margin exactly on the threshold as reaching it despite rounding', () => {
      expect(classifyMargin(2.4 - 1.92, 2.4, THRESHOLDS)).toBe('verde');
    });

    it('follows the configured thresholds', () => {
      expect(classifyMargin(0.5, 2.5, { greenMarginRatio: 0.3, yellowMarginRatio: 0.1 })).toBe('amarelo');
    });
  });

  it('adds up the expenses of each category', () => {
    const totals = sumByCategory([
      { amount: 90, category: 'racao' },
      { amount: 90, category: 'racao' },
      { amount: 40, category: 'energia' },
    ]);

    expect(totals).toMatchObject({ racao: 180, energia: 40, outros: 0 });
  });
});
