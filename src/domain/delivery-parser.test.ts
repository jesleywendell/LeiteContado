import { describe, expect, it } from 'vitest';
import { parseDelivery } from './delivery-parser';

const PRODUCERS = [
  { id: 1, name: 'José Bento' },
  { id: 2, name: 'Maria do Carmo' },
  { id: 3, name: 'Antônio Pereira' },
  { id: 4, name: 'Maria Rita' },
];

describe('delivery parser', () => {
  it.each([
    ['José entregou 42 litros', 1, 42],
    ['jose entregou quarenta e dois litros', 1, 42],
    ['Antônio, 30 litros e meio', 3, 30.5],
    ['trinta litros do Antonio Pereira', 3, 30],
    ['Maria do Carmo entregou 55 L', 2, 55],
    ['José Bento 18', 1, 18],
  ])('understands "%s"', (sentence, producerId, litres) => {
    expect(parseDelivery(sentence, PRODUCERS)).toEqual({ producerId, litres, isAmbiguous: false });
  });

  it('does not guess between two producers with the same first name', () => {
    expect(parseDelivery('Maria entregou 20 litros', PRODUCERS)).toEqual({
      producerId: null,
      litres: 20,
      isAmbiguous: true,
    });
  });

  it('keeps the litres when the name is unknown', () => {
    expect(parseDelivery('Pedro entregou 20 litros', PRODUCERS)).toMatchObject({ producerId: null, litres: 20 });
  });

  it('keeps the producer when the litres are missing', () => {
    expect(parseDelivery('José entregou o leite', PRODUCERS)).toMatchObject({ producerId: 1, litres: null });
  });
});
