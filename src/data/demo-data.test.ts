import { describe, expect, it } from 'vitest';
import {
  classifyMargin,
  computeCostPerLitre,
  computeMarginPerLitre,
  computeRevenue,
  sumAmounts,
  sumLitres,
} from '../domain/calculations';
import { fortnightOf, previousFortnight } from '../domain/fortnight';
import { buildDemoData, DEMO_SETTINGS, spreadLitres, type DemoData } from './demo-data';

const TODAYS = [
  new Date(2026, 11, 10, 15, 0),
  new Date(2026, 11, 1, 5, 0),
  new Date(2026, 11, 16, 8, 0),
  new Date(2027, 2, 3, 9, 0),
  new Date(2027, 0, 31, 22, 0),
];

function closedTotals(data: DemoData, now: Date, producerId: number) {
  const closedId = previousFortnight(fortnightOf(now.getTime()));
  const litres = sumLitres(
    data.deliveries.filter((d) => d.producerId === producerId && fortnightOf(d.deliveredAt) === closedId),
  );
  const expenses = sumAmounts(
    data.expenses.filter((e) => e.producerId === producerId && fortnightOf(e.spentAt) === closedId),
  );
  return { litres, expenses };
}

describe('demo data', () => {
  it('splits a total into daily amounts that add up exactly', () => {
    for (const days of [13, 14, 15, 16]) {
      expect(spreadLitres(420, days).reduce((a, b) => a + b, 0)).toBe(420);
    }
  });

  describe.each(TODAYS)('seeded on %s', (now) => {
    const data = buildDemoData(now);

    it('gives José the example of the pitch', () => {
      const { litres, expenses } = closedTotals(data, now, 1);

      expect(data.producers[0]?.name).toBe('José Bento');
      expect(litres).toBe(420);
      expect(computeRevenue(litres, DEMO_SETTINGS.pricePerLitre)).toBe(1050);
      expect(expenses).toBe(780);
      expect(computeCostPerLitre(expenses, litres)?.toFixed(2)).toBe('1.86');
    });

    it('has producers on each color of the traffic light', () => {
      const statuses = data.producers.map(({ id }) => {
        const { litres, expenses } = closedTotals(data, now, id);
        const margin = computeMarginPerLitre(DEMO_SETTINGS.pricePerLitre, expenses / litres);
        return classifyMargin(margin, DEMO_SETTINGS.pricePerLitre, DEMO_SETTINGS);
      });

      expect(data.producers).toHaveLength(8);
      expect(new Set(statuses)).toEqual(new Set(['verde', 'amarelo', 'vermelho']));
    });

    it('records nothing in the future', () => {
      const times = [...data.deliveries.map((d) => d.deliveredAt), ...data.expenses.map((e) => e.spentAt)];
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();

      expect(times.every((time) => time < endOfToday)).toBe(true);
      expect(data.deliveries.every((d) => d.deliveredAt <= now.getTime())).toBe(true);
    });
  });
});
