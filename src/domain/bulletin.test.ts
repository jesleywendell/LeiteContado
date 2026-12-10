import { describe, expect, it } from 'vitest';
import { buildDemoData, DEMO_SETTINGS } from '../data/demo-data';
import { buildBulletin, type TankRecords } from './bulletin';
import { buildSpokenBulletin, moneyToSpeech } from './spoken-bulletin';
import { chooseTip } from './tip';

const demo = buildDemoData(new Date(2026, 11, 10, 15, 0));
const records: TankRecords = {
  ...demo,
  deliveries: demo.deliveries.map((delivery, index) => ({ ...delivery, id: index + 1 })),
  expenses: demo.expenses.map((expense, index) => ({ ...expense, id: index + 1 })),
  settings: DEMO_SETTINGS,
};
const CLOSED = '2026-11-2';
const bulletinOf = (name: string, source = records) => {
  const id = source.producers.find((producer) => producer.name.startsWith(name))?.id ?? 0;
  return buildBulletin(source, id, CLOSED);
};

describe('bulletin', () => {
  it('shows José the numbers of the pitch', () => {
    const bulletin = bulletinOf('José');

    expect(bulletin).toMatchObject({ litres: 420, revenue: 1050, totalExpenses: 780, status: 'verde', isClosed: true });
    expect(bulletin.costPerLitre?.toFixed(2)).toBe('1.86');
    expect(bulletin.marginPerLitre?.toFixed(2)).toBe('0.64');
    expect(bulletin.expensesByCategory.racao).toBe(540);
  });

  it('keeps the price of the day the fortnight was closed', () => {
    const expensive = { ...records, settings: { ...DEMO_SETTINGS, pricePerLitre: 3 } };

    expect(bulletinOf('José', expensive).revenue).toBe(1050);
  });

  it('hides the neighbors average when there are too few of them', () => {
    const small = { ...records, producers: records.producers.slice(0, 3) };

    expect(buildBulletin(small, 1, CLOSED).neighborsRationPerLitre).toBeNull();
  });

  it('does not judge a producer who recorded no expense', () => {
    const bulletin = bulletinOf('José', { ...records, expenses: [] });

    expect(bulletin).toMatchObject({ costPerLitre: null, marginPerLitre: null, status: null });
    expect(chooseTip(bulletin).kind).toBe('sem-gastos');
  });

  describe('tip', () => {
    it('suggests group buying when ration is far above the neighbors', () => {
      const tip = chooseTip(bulletinOf('Francisca'));

      expect(tip.kind).toBe('racao-alta');
      expect(tip.text).toMatch(/\d+% acima da média dos vizinhos.*em grupo/);
    });

    it('suggests reviewing purchases when the margin is negative and ration is normal', () => {
      const bulletin = { ...bulletinOf('Francisca'), neighborsRationPerLitre: null };

      expect(chooseTip(bulletin).kind).toBe('margem-negativa');
    });

    it('encourages the producer on green', () => {
      expect(chooseTip(bulletinOf('José')).kind).toBe('verde');
    });

    it('points at the biggest expense on yellow', () => {
      expect(chooseTip(bulletinOf('Luzia'))).toMatchObject({ kind: 'amarelo' });
      expect(chooseTip(bulletinOf('Luzia')).text).toContain('ração');
    });
  });

  describe('spoken version', () => {
    it.each([
      [1.857, '1 real e 86 centavos'],
      [1050, '1.050 reais'],
      [0.64, '64 centavos'],
      [-0.01, '1 centavo'],
      [0, '0 reais'],
    ])('says %s as "%s"', (value, spoken) => {
      expect(moneyToSpeech(value)).toBe(spoken);
    });

    it('reads the whole bulletin without currency symbols', () => {
      const text = buildSpokenBulletin(bulletinOf('José'), 'José Bento').join(' ');

      expect(text).toContain('Olá, José.');
      expect(text).toContain('Você entregou 420 litros.');
      expect(text).toContain('Você recebe 1.050 reais.');
      expect(text).not.toContain('R$');
    });
  });
});
