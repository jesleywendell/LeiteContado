import { sumOf, type CategoryTotals } from './totals';
import { CATEGORY_IDS, type CategoryId, type CommunityMonth } from './types';

export type Standing = 'acima' | 'perto' | 'abaixo';

/** Within this many percent of the average, spending counts as close to it. */
export const CLOSE_TO_AVERAGE_PERCENT = 10;

export type CategoryComparison = {
  category: CategoryId;
  mine: number;
  average: number;
  /** Mine minus the average, in reais. Negative when the producer spent less. */
  difference: number;
  standing: Standing;
};

export type MonthComparison = Omit<CategoryComparison, 'category'> & {
  othersCount: number;
  /** Only the categories where someone spent something. */
  categories: CategoryComparison[];
  /** The category furthest above the average, when any is above it. */
  biggestExcess: CategoryComparison | null;
};

/** Compares in whole cents and percents: 110 against 100 is exactly 10% above, never a hair over. */
export function standingOf(mine: number, average: number): Standing {
  const mineCents = Math.round(mine * 100);
  const averageCents = Math.round(average * 100);
  if (mineCents * 100 > averageCents * (100 + CLOSE_TO_AVERAGE_PERCENT)) return 'acima';
  return mineCents * 100 < averageCents * (100 - CLOSE_TO_AVERAGE_PERCENT) ? 'abaixo' : 'perto';
}

const roundToCents = (reais: number): number => Math.round(reais * 100) / 100;

function compareAmounts(mine: number, average: number) {
  return { mine, average, difference: roundToCents(mine - average), standing: standingOf(mine, average) };
}

export function compareWithCommunity(own: CategoryTotals, community: CommunityMonth): MonthComparison {
  const categories = CATEGORY_IDS.flatMap((category) => {
    const mine = own[category] ?? 0;
    const average = community.average[category];
    return mine === 0 && average === 0 ? [] : [{ category, ...compareAmounts(mine, average) }];
  });
  const biggestExcess = categories
    .filter(({ standing }) => standing === 'acima')
    .reduce<CategoryComparison | null>(
      (biggest, candidate) => (biggest && biggest.difference >= candidate.difference ? biggest : candidate),
      null,
    );

  return {
    ...compareAmounts(sumOf(own), sumOf(community.average)),
    othersCount: community.others,
    categories,
    biggestExcess,
  };
}
