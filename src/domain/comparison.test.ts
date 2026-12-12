import { describe, expect, it } from 'vitest';
import { compareWithCommunity, standingOf } from './comparison';
import type { CommunityMonth } from './types';

const community = (average: Partial<CommunityMonth['average']>, others = 7): CommunityMonth => ({
  others,
  average: { racao: 0, 'sal-mineral': 0, sanidade: 0, energia: 0, 'mao-de-obra': 0, outros: 0, ...average },
});

describe('standing', () => {
  it.each([
    [111, 100, 'acima'],
    [110, 100, 'perto'],
    [100, 100, 'perto'],
    [90, 100, 'perto'],
    [89, 100, 'abaixo'],
    [0, 0, 'perto'],
    [5, 0, 'acima'],
    [0, 80, 'abaixo'],
  ] as const)('puts %s against an average of %s as "%s"', (mine, average, expected) => {
    expect(standingOf(mine, average)).toBe(expected);
  });
});

describe('comparison with the community', () => {
  const average = community({ racao: 566.43, 'sal-mineral': 39.29, 'mao-de-obra': 128.57 }, 7);

  it('compares each category the producer or the others spent on', () => {
    const { categories } = compareWithCommunity({ racao: 810, 'sal-mineral': 80, outros: 150 }, average);

    expect(categories).toEqual([
      { category: 'racao', mine: 810, average: 566.43, difference: 243.57, standing: 'acima' },
      { category: 'sal-mineral', mine: 80, average: 39.29, difference: 40.71, standing: 'acima' },
      { category: 'mao-de-obra', mine: 0, average: 128.57, difference: -128.57, standing: 'abaixo' },
      { category: 'outros', mine: 150, average: 0, difference: 150, standing: 'acima' },
    ]);
  });

  it('leaves out a category nobody spent on', () => {
    const { categories } = compareWithCommunity({ racao: 100 }, average);

    expect(categories.map(({ category }) => category)).not.toContain('energia');
  });

  it('points to the category furthest above the average', () => {
    const { biggestExcess } = compareWithCommunity({ racao: 810, 'sal-mineral': 80, outros: 150 }, average);

    expect(biggestExcess).toMatchObject({ category: 'racao', difference: 243.57 });
  });

  it('points to nothing when no category is above the average', () => {
    const { biggestExcess } = compareWithCommunity({ racao: 500 }, average);

    expect(biggestExcess).toBeNull();
  });

  it('weighs the whole month against the average of the others', () => {
    const month = compareWithCommunity({ racao: 810, 'sal-mineral': 80 }, average);

    expect(month).toMatchObject({ mine: 890, average: 734.29, difference: 155.71, standing: 'acima', othersCount: 7 });
  });

  it('compares a month with no expense of the producer', () => {
    const month = compareWithCommunity({}, average);

    expect(month).toMatchObject({ mine: 0, standing: 'abaixo' });
  });
});
