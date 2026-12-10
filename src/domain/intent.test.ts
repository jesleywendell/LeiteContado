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
        [['Ração', 600], ['Combustível', 80]],
      ],
      ['gastei R$ 600 de ração e 80 de combustível', [['Ração', 600], ['Combustível', 80]]],
      ['30 reais de sal e 50 reais de vacina', [['Sal', 30], ['Vacina', 50]]],
      ['ração 180, sal 40', [['Ração', 180], ['Sal', 40]]],
      ['50 reais de vacina e vermífugo e 30 de sal', [['Vacina', 50], ['Sal', 30]]],
      ['um saco de ração por 95 e 2 vacinas por 40 e diesel 30', [['Ração', 95], ['Vacina', 40], ['Diesel', 30]]],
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
      ['Quero conseguir guardar 200 reais todo mês.', 'meta'],
      ['quero que sobre 400 reais', 'meta'],
      ['minha meta é o litro custar 1,80', 'meta'],
      ['quero gastar menos com ração', 'meta'],
      ['Se eu gastar mais 300 reais com ração, quanto vai sobrar?', 'simulacao'],
      ['E se o preço do leite cair 20 centavos?', 'simulacao'],
      ['quanto sobraria se eu comprasse ração por 600', 'simulacao'],
      ['quanto sobrou', 'pergunta'],
      ['quanto eu gastei', 'pergunta'],
      ['quero saber quanto gastei', 'pergunta'],
      ['a ração de 180 reais já entrou?', 'pergunta'],
      ['Preciso comprar cinco sacos de ração nesta semana.', 'compra-futura'],
      ['vou pagar o veterinário amanhã, 150 reais', 'compra-futura'],
      ['bom dia', 'incompleto'],
      ['se eu vender 2 vacas por 3000 reais', 'simulacao'],
    ])('reads "%s" as %s', (sentence, kind) => {
      expect(parseIntent(sentence).kind).toBe(kind);
    });
  });

  it('does not take the preposition "sobre" for a wish to have money left', () => {
    expect(parseIntent('quero saber sobre a vacina de 30 reais').kind).not.toBe('meta');
  });

  describe('goal', () => {
    it('halves a monthly amount, since the app counts by fortnight', () => {
      expect(parseIntent('Quero conseguir guardar 200 reais todo mês.')).toMatchObject({
        goal: { kind: 'sobra', target: 100, wasMonthly: true },
      });
    });

    it('reads a target for the cost of a litre', () => {
      expect(parseIntent('minha meta é o litro custar 1,80')).toMatchObject({
        goal: { kind: 'custo', target: 1.8, wasMonthly: false },
      });
    });

    it('leaves the target empty when no number fits a known goal', () => {
      expect(parseIntent('quero gastar menos com ração')).toMatchObject({ goal: { kind: null, target: null } });
    });
  });
});
