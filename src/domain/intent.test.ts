import { describe, expect, it } from 'vitest';
import { parseIntent } from './intent';

const amountsOf = (sentence: string) => {
  const intent = parseIntent(sentence);
  return intent.kind === 'gastos' ? intent.expenses.map(({ item, amount }) => [item, amount]) : intent.kind;
};

describe('parseIntent', () => {
  describe('money already spent', () => {
    it.each([
      ['Hoje comprei cinco sacos de ração por 600 reais.', [['Ração', 600]]],
      ['comprei ração para ver se o leite vai aumentar, 180 reais', [['Ração', 180]]],
      ['paguei o veterinário 150', [['Veterinário', 150]]],
      ['quarenta e cinco reais e cinquenta centavos de remédio', [['Remédio', 45.5]]],
      ['2 sacos de ração, 90 reais cada, 180 reais no total', [['Ração', 180]]],
      ['sal mineral e vacina por 100 reais', [['Sal mineral', 100]]],
      ['quero anotar 30 reais de sal', [['Sal', 30]]],
      ['gastei 100 reais de ração e de sal', [['Ração', 100]]],
    ])('records "%s"', (sentence, expected) => {
      expect(amountsOf(sentence)).toEqual(expected);
    });

    it.each([
      [
        'Hoje comprei cinco sacos de ração por 600 reais e também gastei 80 reais de combustível.',
        [
          ['Ração', 600],
          ['Combustível', 80],
        ],
      ],
      [
        'gastei R$ 600 de ração e 80 de combustível',
        [
          ['Ração', 600],
          ['Combustível', 80],
        ],
      ],
      [
        '30 reais de sal e 50 reais de vacina',
        [
          ['Sal', 30],
          ['Vacina', 50],
        ],
      ],
      [
        'ração 180, sal 40',
        [
          ['Ração', 180],
          ['Sal', 40],
        ],
      ],
      [
        'um saco de ração por 95 e 2 vacinas por 40 e diesel 30',
        [
          ['Ração', 95],
          ['Vacina', 40],
          ['Diesel', 30],
        ],
      ],
    ])('separates the expenses of "%s"', (sentence, expected) => {
      expect(amountsOf(sentence)).toEqual(expected);
    });

    it('keeps half a bag together with its bags', () => {
      const intent = parseIntent('2 sacos e meio de ração por 200 e sal por 40');

      expect(intent).toMatchObject({ expenses: [{ quantity: 2.5, amount: 200 }, { amount: 40 }] });
    });
  });

  describe('everything that must not become an expense', () => {
    it.each([
      'Quero conseguir guardar 200 reais todo mês.',
      'quero que sobre 400 reais',
      'minha meta é o litro custar 1,80',
      'Se eu gastar mais 300 reais com ração, quanto vai sobrar?',
      'E se o preço do leite cair 20 centavos?',
      'quanto sobrou',
      'quero saber quanto gastei',
      'a ração de 180 reais já entrou?',
      'Preciso comprar cinco sacos de ração nesta semana.',
      'vou pagar o veterinário amanhã, 150 reais',
      'se eu vender 2 vacas por 3000 reais',
    ])('reads "%s" as no expense', (sentence) => {
      expect(parseIntent(sentence).kind).toBe('nao-e-gasto');
    });

    it('offers the expense of a plan that may have been misread, but never on a past day', () => {
      const intent = parseIntent('vou pagar o veterinário ontem, 150 reais');

      expect(intent).toMatchObject({ kind: 'nao-e-gasto', expense: { item: 'Veterinário', amount: 150, day: null } });
    });

    it('offers nothing when no expense can be read from it', () => {
      expect(parseIntent('quanto sobrou')).toEqual({ kind: 'nao-e-gasto', expense: null });
    });
  });

  it('does not take the preposition "sobre" for a wish to have money left', () => {
    expect(parseIntent('quero saber sobre a vacina de 30 reais').kind).toBe('gastos');
  });

  it('asks again when nothing was understood', () => {
    expect(parseIntent('bom dia')).toMatchObject({ kind: 'incompleto', failure: { reason: 'not-understood' } });
  });
});
