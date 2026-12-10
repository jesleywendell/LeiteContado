import { describe, expect, it } from 'vitest';
import { parseDecimal, toDecimalText, tokenize } from './numbers';

const values = (sentence: string) => tokenize(sentence).flatMap((token) => (token.value === null ? [] : [token.value]));

describe('numbers', () => {
  it.each([
    ['quarenta e dois', [42]],
    ['cento e vinte e cinco', [125]],
    ['mil e duzentos', [1200]],
    ['mil duzentos e cinquenta', [1250]],
    ['2 mil', [2000]],
    ['1,5 mil', [1500]],
    ['dois e três', [2, 3]],
    ['três e meio', [3.5]],
    ['R$ 1.200,50', [1200.5]],
  ])('reads "%s" as %j', (sentence, expected) => {
    expect(values(sentence)).toEqual(expected);
  });

  it('writes field values with a decimal comma', () => {
    expect(toDecimalText(42.5)).toBe('42,5');
    expect(toDecimalText(0.1 * 100)).toBe('10');
    expect(toDecimalText(null)).toBe('');
  });

  it('reads the decimal comma and the thousands dot', () => {
    expect(parseDecimal('42,5')).toBe(42.5);
    expect(parseDecimal('1.200')).toBe(1200);
    expect(parseDecimal('2.5')).toBe(2.5);
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('')).toBeNull();
  });
});
