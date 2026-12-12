// Everything in this file is FICTITIOUS: the community, the neighbours and the numbers.
import { monthOf, recentMonths, type MonthId } from '../domain/month';
import type { CategoryTotals } from '../domain/totals';
import { perCategory, type CommunityMonth } from '../domain/types';

export const DEMO_COMMUNITY_NAME = 'Comunidade Carnaúba Verde (fictícia)';
export const DEMO_COMMUNITY_CODE = 'CARNAUBA';

/** What each of the seven neighbours spends in a full month. */
const NEIGHBOURS: readonly CategoryTotals[] = [
  { racao: 630, 'sal-mineral': 90, 'mao-de-obra': 240 },
  { racao: 450, sanidade: 150, energia: 90 },
  { racao: 720, sanidade: 180, energia: 100 },
  { racao: 630, 'sal-mineral': 80, 'mao-de-obra': 300 },
  { racao: 360, 'sal-mineral': 60, outros: 170 },
  { racao: 900, 'mao-de-obra': 360, energia: 120 },
  { racao: 270, 'sal-mineral': 45, sanidade: 135 },
];

/** Months are never identical: each neighbour drifts a little from month to month. */
const DRIFT = [1, 0.96, 1.04, 0.98, 1.03, 0.95, 1.05];

const DEMO_MONTHS = 3;

/** The share of the month that has gone by: the running month is only partly spent. */
function elapsedShare(month: MonthId, now: number): number {
  if (month !== monthOf(now)) return 1;
  const today = new Date(now);
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  return today.getDate() / daysInMonth;
}

export type NeighbourMonth = { month: MonthId; totals: CategoryTotals };

/** The last three months of each neighbour, the running one included. */
export function demoNeighbours(now: number): NeighbourMonth[][] {
  return NEIGHBOURS.map((base, neighbour) =>
    recentMonths(now, DEMO_MONTHS).map((month, position) => {
      const drift = DRIFT[(neighbour + position) % DRIFT.length] ?? 1;
      const share = elapsedShare(month, now);
      const totals = Object.fromEntries(
        Object.entries(base)
          .map(([category, reais]) => [category, Math.round(reais * drift * share)] as const)
          .filter(([, reais]) => reais > 0),
      );
      return { month, totals };
    }),
  );
}

/** The average the server gives back to a phone that is not one of the seven. */
export function demoCommunityMonths(now: number): Record<MonthId, CommunityMonth> {
  const neighbours = demoNeighbours(now);
  return Object.fromEntries(
    recentMonths(now, DEMO_MONTHS).map((month, position) => {
      const spent = neighbours.map((months) => months[position]?.totals ?? {});
      const average = perCategory((category) => {
        const cents = spent.reduce((total, totals) => total + Math.round((totals[category] ?? 0) * 100), 0);
        return Math.round(cents / spent.length) / 100;
      });
      return [month, { others: spent.length, average }];
    }),
  );
}
