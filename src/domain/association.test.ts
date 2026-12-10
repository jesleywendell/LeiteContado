import { describe, expect, it } from 'vitest';
import { buildDemoData, DEMO_SETTINGS } from '../data/demo-data';
import { buildAssociationSummary } from './association';
import type { TankRecords } from './bulletin';
import { buildClosingCsv } from './csv';

const demo = buildDemoData(new Date(2026, 11, 10, 15, 0));
const records: TankRecords = {
  ...demo,
  deliveries: demo.deliveries.map((delivery, index) => ({ ...delivery, id: index + 1 })),
  expenses: demo.expenses.map((expense, index) => ({ ...expense, id: index + 1 })),
  settings: DEMO_SETTINGS,
};
const CLOSED = '2026-11-2';

describe('association summary', () => {
  const summary = buildAssociationSummary(records, CLOSED);

  it('adds up the milk and counts who delivered', () => {
    expect(summary).toMatchObject({ totalLitres: 3450, activeProducers: 8 });
  });

  it('averages cost and margin by volume', () => {
    const spent = 780 + 960 + 690 + 1000 + 1010 + 590 + 1380 + 450;

    expect(summary.averageCostPerLitre).toBeCloseTo(spent / 3450, 6);
    expect(summary.averageMarginPerLitre).toBeCloseTo(2.5 - spent / 3450, 6);
  });

  it('distributes the producers over the traffic light', () => {
    expect(summary.statusCounts).toEqual({ verde: 5, amarelo: 2, vermelho: 1, 'sem-dados': 0 });
  });

  it('has no averages in a fortnight without data', () => {
    expect(buildAssociationSummary(records, '2020-01-1')).toMatchObject({
      totalLitres: 0,
      averageCostPerLitre: null,
      averageMarginPerLitre: null,
    });
  });
});

describe('closing spreadsheet', () => {
  const lines = buildClosingCsv(records, CLOSED).split('\r\n');

  it('has one line per producer, with decimal commas, and a total', () => {
    expect(lines).toHaveLength(10);
    expect(lines[1]).toMatch(/^José Bento;\d+;420,00;2,50;1050,00$/);
    expect(lines.at(-1)).toMatch(/^Total;\d+;3450,00;2,50;8625,00$/);
  });

  it('keeps expenses out of the file', () => {
    expect(lines.join('\n')).not.toMatch(/780,00/);
  });

  it('neutralizes names that a spreadsheet would run as a formula', () => {
    const hostile = {
      ...records,
      producers: records.producers.map((producer) => ({ ...producer, name: '=SOMA(A1;A2)' })),
    };

    expect(buildClosingCsv(hostile, CLOSED).split('\r\n')[1]).toMatch(/^"'=SOMA\(A1;A2\)";/);
  });
});
