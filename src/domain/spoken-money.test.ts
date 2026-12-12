import { describe, expect, it } from 'vitest';
import { moneyToSpeech, speakAmounts } from './spoken-money';

describe('spoken money', () => {
  it.each([
    [1.86, '1 real e 86 centavos'],
    [600, '600 reais'],
    [0.05, '5 centavos'],
    [1200.5, '1.200 reais e 50 centavos'],
    [0, '0 reais'],
  ])('says %s as "%s"', (value, expected) => {
    expect(moneyToSpeech(value)).toBe(expected);
  });

  it('rewrites each amount of a sentence for the voice', () => {
    expect(speakAmounts('Você gastou R$ 1.230,00 e a média foi R$ 980,50.')).toBe(
      'Você gastou 1.230 reais e a média foi 980 reais e 50 centavos.',
    );
  });
});
