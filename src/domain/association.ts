import { buildBulletin, type TankRecords } from './bulletin';
import { computeCostPerLitre, computeMarginPerLitre, sumAmounts, sumByCategory, sumLitres, type MarginStatus } from './calculations';
import { fortnightOf, type FortnightId } from './fortnight';
import type { CategoryId } from './types';

export type SemaphoreKey = MarginStatus | 'sem-dados';

/** Totals of the whole tank. Nothing here points at one producer. */
export type AssociationSummary = {
  pricePerLitre: number;
  totalLitres: number;
  activeProducers: number;
  averageCostPerLitre: number | null;
  averageMarginPerLitre: number | null;
  statusCounts: Record<SemaphoreKey, number>;
  expensesByCategory: Record<CategoryId, number>;
};

export function buildAssociationSummary(records: TankRecords, fortnightId: FortnightId): AssociationSummary {
  const active = records.producers
    .map((producer) => buildBulletin(records, producer.id, fortnightId))
    .filter((bulletin) => bulletin.litres > 0);
  const withExpenses = active.filter((bulletin) => bulletin.costPerLitre !== null);

  const closure = records.closures.find((candidate) => candidate.fortnightId === fortnightId);
  const pricePerLitre = closure?.pricePerLitre ?? records.settings.pricePerLitre;

  // Weighted by volume: all the money spent over all the milk of those who recorded spending.
  const averageCostPerLitre = computeCostPerLitre(
    withExpenses.reduce((total, bulletin) => total + bulletin.totalExpenses, 0),
    sumLitres(withExpenses),
  );

  const statusCounts = active.reduce<Record<SemaphoreKey, number>>(
    (counts, { status }) => ({ ...counts, [status ?? 'sem-dados']: counts[status ?? 'sem-dados'] + 1 }),
    { verde: 0, amarelo: 0, vermelho: 0, 'sem-dados': 0 },
  );

  const expenses = records.expenses.filter((expense) => fortnightOf(expense.spentAt) === fortnightId);

  return {
    pricePerLitre,
    totalLitres: sumLitres(active),
    activeProducers: active.length,
    averageCostPerLitre: sumAmounts(expenses) > 0 ? averageCostPerLitre : null,
    averageMarginPerLitre:
      averageCostPerLitre === null ? null : computeMarginPerLitre(pricePerLitre, averageCostPerLitre),
    statusCounts,
    expensesByCategory: sumByCategory(expenses),
  };
}
