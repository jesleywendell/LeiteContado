import { describe, expect, it } from 'vitest';
import { buildDemoData, DEMO_SETTINGS } from '../data/demo-data';
import { buildBulletin, type TankRecords } from './bulletin';
import { replyToExpense, replyToQuestion, replyToSimulation } from './replies';
import { parseScenario } from './simulation';
import { buildSpokenBulletin, speakAmounts } from './spoken-bulletin';
import type { Expense, Goal } from './types';

const NOW = new Date(2026, 11, 10, 15, 0);
const demo = buildDemoData(NOW);
const records: TankRecords = {
  ...demo,
  deliveries: demo.deliveries.map((delivery, index) => ({ ...delivery, id: index + 1 })),
  expenses: demo.expenses.map((expense, index) => ({ ...expense, id: index + 1 })),
  settings: DEMO_SETTINGS,
};
const closed = buildBulletin(records, 1, '2026-11-2');
const running = buildBulletin(records, 1, '2026-12-1');
const goal: Goal = { producerId: 1, kind: 'sobra', target: 400 };
const textOf = (reply: { sentences: string[] }) => reply.sentences.join(' ').replace(/\s/g, ' ');

describe('replies', () => {
  const purchase = (quantity: number, amount: number): Expense => ({
    id: 999,
    producerId: 1,
    item: 'Ração',
    quantity,
    unit: 'sacos',
    amount,
    category: 'racao',
    spentAt: NOW.getTime(),
    photo: null,
  });
  const afterBuying = (expense: Expense) => replyToExpense(expense, [...records.expenses, expense], goal);

  it('warns when the same thing got more expensive, and ties it to the goal', () => {
    const reply = afterBuying(purchase(5, 600));

    expect(reply.isAlert).toBe(true);
    expect(textOf(reply)).toContain('Saiu R$ 120,00 por saco. Da última vez, foi R$ 90,00.');
    expect(textOf(reply)).toContain('São R$ 150,00 a mais nesta compra.');
    expect(textOf(reply)).toContain('Isso pesa na sua meta: sobrar R$ 400,00 na quinzena.');
  });

  it('gives the total of the category when the price did not change', () => {
    const reply = afterBuying(purchase(2, 180));

    expect(reply.isAlert).toBe(false);
    expect(textOf(reply)).toBe('Anotei R$ 180,00 de ração. Em “Ração”, já são R$ 720,00 na quinzena.');
  });

  it('only confirms when there is nothing else to say', () => {
    const only = purchase(2, 180);

    expect(replyToExpense(only, [only], null).sentences).toHaveLength(1);
  });

  it('reads aloud the same amounts it shows', () => {
    expect(speakAmounts(textOf(afterBuying(purchase(5, 600))))).toContain('Saiu 120 reais por saco');
  });

  describe('simulation', () => {
    it.each([
      ['e se o preço do leite cair 20 centavos?', 'Com o litro a R$ 2,30, sobrariam R$ 186,00.'],
      ['e se o leite subir para 3 reais', 'Com o litro a R$ 3,00, sobrariam R$ 480,00.'],
      ['se o litro for 2,30', 'Com o litro a R$ 2,30, sobrariam R$ 186,00.'],
      ['se eu gastar mais 300 reais com ração', 'Gastando R$ 300,00 a mais, faltariam R$ 30,00.'],
      ['se eu gastar 100 a menos', 'Gastando R$ 100,00 a menos, sobrariam R$ 370,00.'],
    ])('answers "%s"', (sentence, expected) => {
      const text = textOf(replyToSimulation(closed, parseScenario(sentence), null));

      expect(text).toContain('nada foi anotado');
      expect(text).toContain('sobraram R$ 270,00.');
      expect(text).toContain(expected);
    });

    it('says whether the goal would still be reached', () => {
      const reached = { ...goal, target: 200 };

      expect(textOf(replyToSimulation(closed, parseScenario('se eu gastar mais 50 reais'), reached))).toContain(
        'ainda seria alcançada',
      );
      expect(textOf(replyToSimulation(closed, parseScenario('se eu gastar mais 300 reais'), reached))).toContain(
        'não seria alcançada',
      );
    });

    it.each(['se o preço da ração subir 10 reais', 'se eu vender uma vaca'])('does not guess "%s"', (sentence) => {
      expect(parseScenario(sentence)?.kind).not.toBe('mudanca-preco');
      expect(parseScenario(sentence)?.kind).not.toBe('novo-preco');
    });

    it('asks for records before doing the math', () => {
      const empty = buildBulletin({ ...records, expenses: [] }, 1, '2026-11-2');

      expect(textOf(replyToSimulation(empty, parseScenario('se eu gastar 50'), null))).toContain('Faltam');
    });
  });

  it('speaks the goal in the bulletin without currency symbols', () => {
    const text = buildSpokenBulletin(closed, 'José Bento', goal).join(' ');

    expect(text).toContain('Sua meta é sobrar 400 reais na quinzena.');
    expect(text).not.toContain('R$');
  });

  it('answers a question with the last payment, the running fortnight and the goal', () => {
    const text = textOf(replyToQuestion(closed, running, goal));

    expect(text).toContain('Na quinzena de 16 a 30 de novembro de 2026, sobraram R$ 270,00.');
    expect(text).toContain('Nesta quinzena, até agora:');
    expect(text).toContain('Para a meta, faltaram R$ 130,00.');
  });
});
