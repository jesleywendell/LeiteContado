import {
  classifyMargin,
  computeCostPerLitre,
  computeMarginPerLitre,
  computeRevenue,
  sumAmounts,
  sumByCategory,
  sumLitres,
  type MarginStatus,
} from './calculations';
import { fortnightOf, type FortnightId } from './fortnight';
import type { CategoryId, Closure, Delivery, Expense, Producer, Settings } from './types';

/** With fewer neighbors, the "average" would reveal what one of them spends. */
export const MIN_NEIGHBORS = 3;

export type TankRecords = {
  producers: readonly Producer[];
  deliveries: readonly Delivery[];
  expenses: readonly Expense[];
  closures: readonly Closure[];
  settings: Settings;
};

export type Bulletin = {
  producerId: number;
  fortnightId: FortnightId;
  isClosed: boolean;
  litres: number;
  pricePerLitre: number;
  revenue: number;
  expensesByCategory: Record<CategoryId, number>;
  totalExpenses: number;
  /** Null without milk or without any recorded expense: there is nothing honest to say. */
  costPerLitre: number | null;
  marginPerLitre: number | null;
  status: MarginStatus | null;
  rationPerLitre: number | null;
  neighborsRationPerLitre: number | null;
};

function totalsOf(records: TankRecords, producerId: number, fortnightId: FortnightId) {
  const deliveries = records.deliveries.filter(
    (delivery) => delivery.producerId === producerId && fortnightOf(delivery.deliveredAt) === fortnightId,
  );
  const expenses = records.expenses.filter(
    (expense) => expense.producerId === producerId && fortnightOf(expense.spentAt) === fortnightId,
  );
  const litres = sumLitres(deliveries);
  const expensesByCategory = sumByCategory(expenses);
  const ration = expensesByCategory.racao;

  return {
    litres,
    expensesByCategory,
    totalExpenses: sumAmounts(expenses),
    rationPerLitre: litres > 0 && ration > 0 ? ration / litres : null,
  };
}

function averageOfNeighbors(records: TankRecords, producerId: number, fortnightId: FortnightId): number | null {
  const rations = records.producers
    .filter((producer) => producer.id !== producerId)
    .map((producer) => totalsOf(records, producer.id, fortnightId).rationPerLitre)
    .filter((ration) => ration !== null);

  if (rations.length < MIN_NEIGHBORS) return null;
  return rations.reduce((total, ration) => total + ration, 0) / rations.length;
}

export function buildBulletin(records: TankRecords, producerId: number, fortnightId: FortnightId): Bulletin {
  const closure = records.closures.find((candidate) => candidate.fortnightId === fortnightId);
  const pricePerLitre = closure?.pricePerLitre ?? records.settings.pricePerLitre;
  const totals = totalsOf(records, producerId, fortnightId);

  const costPerLitre = totals.totalExpenses > 0 ? computeCostPerLitre(totals.totalExpenses, totals.litres) : null;
  const marginPerLitre = costPerLitre === null ? null : computeMarginPerLitre(pricePerLitre, costPerLitre);

  return {
    ...totals,
    producerId,
    fortnightId,
    isClosed: closure !== undefined,
    pricePerLitre,
    revenue: computeRevenue(totals.litres, pricePerLitre),
    costPerLitre,
    marginPerLitre,
    status: marginPerLitre === null ? null : classifyMargin(marginPerLitre, pricePerLitre, records.settings),
    neighborsRationPerLitre: averageOfNeighbors(records, producerId, fortnightId),
  };
}
