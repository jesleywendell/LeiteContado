import { describe, expect, it } from 'vitest';
import { parseExpense, splitExpenses } from './expense-parser';
import { parseIntent } from './intent';

/** A Thursday. */
const NOW = new Date(2026, 11, 10, 15, 0).getTime();

const daysOf = (sentence: string) => splitExpenses(sentence, NOW).map(({ amount, day }) => [amount, day]);

describe('the day of a spoken expense', () => {
  it.each([
    ['hoje comprei ração por 180', '2026-12-10'],
    ['ontem comprei ração por 180', '2026-12-09'],
    ['comprei ração anteontem por 180', '2026-12-08'],
    ['antes de ontem comprei ração por 180', '2026-12-08'],
    ['comprei ração há 3 dias por 180', '2026-12-07'],
    ['faz uns três dias, comprei ração por 180', '2026-12-07'],
    ['comprei ração 3 dias atrás por 180', '2026-12-07'],
    ['no dia 5 comprei ração por 180', '2026-12-05'],
    ['comprei ração por 180 no dia vinte e cinco', '2026-11-25'],
    ['dia primeiro comprei ração por 180', '2026-12-01'],
    ['comprei ração dia 5 do mês passado por 180', '2026-11-05'],
    ['comprei ração 15 de novembro por 180', '2026-11-15'],
    ['comprei ração dia 15 do 11 por 180', '2026-11-15'],
    ['comprei ração 05/11 por 180', '2026-11-05'],
    ['comprei ração dia 20 de dezembro por 180', '2025-12-20'],
    ['na segunda comprei ração por 180', '2026-12-07'],
    ['comprei ração sexta-feira por 180', '2026-12-04'],
    ['comprei ração quinta por 180', '2026-12-03'],
    ['comprei ração sábado passado por 180', '2026-12-05'],
    ['comprei ração sábado da semana passada por 180', '2026-12-05'],
  ])('reads "%s" as %s', (sentence, day) => {
    const parsed = parseExpense(sentence, NOW);

    expect(parsed.ok).toBe(true);
    expect(parsed.expense).toMatchObject({ item: 'Ração', amount: 180, quantity: null, day });
  });

  it.each([
    ['comprei ração por 180', 'Ração', 180],
    ['comprei a segunda dose da vacina por 30', 'Vacina', 30],
    ['paguei o vaqueiro, por dia 30 reais', 'Vaqueiro', 30],
    ['comprei 1/2 saco de ração por 50', 'Ração', 50],
    ['3 dias de ajudante, 150 reais', 'Ajudante', 150],
    ['comprei ração 20/13 por 180', 'Ração', 180],
  ])('does not see a day in "%s"', (sentence, item, amount) => {
    expect(parseExpense(sentence, NOW).expense).toMatchObject({ item, amount, day: null });
  });

  it('keeps the words of the day out of the item name', () => {
    expect(parseExpense('comprei peneira na sexta passada por 25 reais', NOW).expense).toMatchObject({
      item: 'Peneira',
      amount: 25,
      day: '2026-12-04',
    });
  });

  it('asks for the amount when the only number said was the day', () => {
    expect(parseExpense('dia 5 comprei ração', NOW)).toMatchObject({
      ok: false,
      reason: 'missing-amount',
      expense: { amount: null, quantity: null, day: '2026-12-05' },
    });
  });

  it.each([
    'ontem comprei ração por 600 reais e 80 de combustível',
    'comprei ração por 600 e 80 de combustível, tudo ontem',
  ])('gives the only day said to every expense of "%s"', (sentence) => {
    expect(daysOf(sentence)).toEqual([
      [600, '2026-12-09'],
      [80, '2026-12-09'],
    ]);
  });

  it('keeps each day with its own expenses', () => {
    expect(daysOf('dia 5 ração 600 e sal 40 e anteontem diesel 80')).toEqual([
      [600, '2026-12-05'],
      [40, '2026-12-05'],
      [80, '2026-12-08'],
    ]);
  });

  it('separates two expenses that end with the day', () => {
    expect(daysOf('ração 600 e diesel 80 no dia 5')).toEqual([
      [600, '2026-12-05'],
      [80, '2026-12-05'],
    ]);
  });

  it('forgets the day of a payment still to be made, which lies ahead', () => {
    expect(parseIntent('vou pagar o veterinário sexta, 150 reais', NOW)).toMatchObject({
      kind: 'nao-e-gasto',
      expense: { amount: 150, day: null },
    });
  });

  it('does not take the day for money spent when what was said is a wish', () => {
    expect(parseIntent('hoje não, dia 5 decidi: quero que sobre 400', NOW)).toMatchObject({
      kind: 'nao-e-gasto',
      expense: null,
    });
  });

  it('does not take the day of a question for money spent', () => {
    expect(parseIntent('gastei quanto no dia 5?', NOW).kind).toBe('nao-e-gasto');
  });
});
