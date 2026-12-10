import { describe, expect, it } from 'vitest';
import { parseExpense } from './expense-parser';

describe('expense parser', () => {
  it.each([
    ['comprei 2 sacos de ração por 180 reais', 'Ração', 2, 'sacos', 180, 'racao'],
    ['comprei três sacos de farelo de milho por duzentos e quarenta', 'Farelo de milho', 3, 'sacos', 240, 'racao'],
    ['gastei R$ 45,50 com sal mineral', 'Sal mineral', null, null, 45.5, 'sal-mineral'],
    ['um saco de sal por noventa contos', 'Sal', 1, 'saco', 90, 'sal-mineral'],
    ['paguei o veterinário 150', 'Veterinário', null, null, 150, 'sanidade'],
    ['3 vacinas 85 reais', 'Vacina', 3, null, 85, 'sanidade'],
    ['paguei cento e vinte reais de energia', 'Energia', null, null, 120, 'energia'],
    ['conta de luz deu 132,90', 'Conta de luz', null, null, 132.9, 'energia'],
    ['20 litros de diesel por 130 reais', 'Diesel', 20, 'litros', 130, 'energia'],
    ['paguei a diária do vaqueiro 60 reais', 'Diária', null, null, 60, 'mao-de-obra'],
    ['2 diárias de ajudante, 120 reais', 'Diária', 2, 'diárias', 120, 'mao-de-obra'],
    ['mil e duzentos reais de silagem', 'Silagem', null, null, 1200, 'racao'],
    ['comprei ração por 2 mil reais', 'Ração', null, null, 2000, 'racao'],
    ['R$ 1.200,00 de ração', 'Ração', null, null, 1200, 'racao'],
    ['dois sacos de ração a 90 reais cada', 'Ração', 2, 'sacos', 180, 'racao'],
    ['2 sacos de ração, 90 reais cada, 180 reais no total', 'Ração', 2, 'sacos', 180, 'racao'],
    ['um saco de 50 quilos de ração por 95', 'Ração', 1, 'saco', 95, 'racao'],
    ['quarenta e cinco reais e cinquenta centavos de remédio', 'Remédio', null, null, 45.5, 'sanidade'],
    ['comprei arame por setenta reais', 'Arame', null, null, 70, 'outros'],
    ['comprei uma peneira por 25 reais', 'Peneira', 1, null, 25, 'outros'],
    ['ração 180', 'Ração', null, null, 180, 'racao'],
  ] as const)('understands "%s"', (sentence, item, quantity, unit, amount, category) => {
    const parsed = parseExpense(sentence);

    expect(parsed.ok).toBe(true);
    expect(parsed.expense).toMatchObject({ item, amount, category, unit });
    if (quantity !== null && unit !== null) expect(parsed.expense.quantity).toBe(quantity);
  });

  it('asks for the amount when only the item was said', () => {
    expect(parseExpense('comprei 2 sacos de ração')).toMatchObject({
      ok: false,
      reason: 'missing-amount',
      expense: { item: 'Ração', quantity: 2, amount: null, category: 'racao' },
    });
  });

  it('asks for one expense at a time when two amounts were said', () => {
    expect(parseExpense('30 reais de sal e 50 reais de vacina')).toMatchObject({ ok: false, reason: 'many-amounts' });
  });

  it.each(['bom dia', '', 'hoje choveu muito'])('does not understand "%s"', (sentence) => {
    expect(parseExpense(sentence)).toMatchObject({ ok: false, reason: 'not-understood' });
  });

  it('does not take "salário" for "sal"', () => {
    expect(parseExpense('salário do rapaz 600 reais').expense.category).toBe('mao-de-obra');
  });
});
