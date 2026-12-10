import { describe, expect, it } from 'vitest';
import { cowTip, parseCows } from './cows';

const cow = (cowName: string, litres: number, rationKg: number | null = 3) => ({ cowName, litres, rationKg });

describe('cow parser', () => {
  it.each([
    ['Mimosa, 3 litros', [cow('Mimosa', 3, null)]],
    ['a vaca Estrela deu oito litros e meio', [cow('Estrela', 8.5, null)]],
    ['Mimosa 3 litros e 2 quilos de ração', [cow('Mimosa', 3, 2)]],
    ['Mimosa três e Maria Bonita cinco', [cow('Mimosa', 3, null), cow('Maria Bonita', 5, null)]],
  ])('understands "%s"', (sentence, cows) => {
    expect(parseCows(sentence)).toEqual(cows);
  });

  it('finds no cow without a name and a number', () => {
    expect(parseCows('3 litros')).toEqual([]);
    expect(parseCows('Mimosa')).toEqual([]);
  });
});

describe('cow tip', () => {
  const herd = [cow('Estrela', 8), cow('Pintada', 6), cow('Boneca', 5)];

  it('points at the low cow that eats the same ration', () => {
    expect(cowTip([cow('Mimosa', 3), ...herd])).toBe(
      'A Mimosa deu 3 L e come a mesma ração das outras; converse com o técnico.',
    );
  });

  it('says so when the low cow eats less', () => {
    expect(cowTip([cow('Mimosa', 3, 1), ...herd])).toContain('come menos ração');
  });

  it('does not mention ration that was not recorded', () => {
    expect(cowTip([cow('Mimosa', 3, null), ...herd])).toContain('bem menos que as outras');
  });

  it('stays quiet with an even herd or too few cows', () => {
    expect(cowTip(herd)).toBeNull();
    expect(cowTip([cow('Mimosa', 1), cow('Estrela', 8)])).toBeNull();
  });
});
