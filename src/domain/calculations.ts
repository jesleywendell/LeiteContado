import { CATEGORY_IDS, type CategoryId, type Delivery, type Expense, type Settings } from './types';

export type MarginStatus = 'verde' | 'amarelo' | 'vermelho';

/** Absorbs binary rounding, so a margin exactly on a threshold counts as reaching it. */
const TOLERANCE = 1e-9;

export function sumLitres(deliveries: readonly Pick<Delivery, 'litres'>[]): number {
  return deliveries.reduce((total, delivery) => total + delivery.litres, 0);
}

export function sumAmounts(expenses: readonly Pick<Expense, 'amount'>[]): number {
  return expenses.reduce((total, expense) => total + expense.amount, 0);
}

export function sumByCategory(
  expenses: readonly Pick<Expense, 'amount' | 'category'>[],
): Record<CategoryId, number> {
  const empty = Object.fromEntries(CATEGORY_IDS.map((category) => [category, 0])) as Record<CategoryId, number>;
  return expenses.reduce(
    (totals, expense) => ({ ...totals, [expense.category]: totals[expense.category] + expense.amount }),
    empty,
  );
}

export function computeRevenue(litres: number, pricePerLitre: number): number {
  return litres * pricePerLitre;
}

export function computeCostPerLitre(totalExpenses: number, litres: number): number | null {
  return litres > 0 ? totalExpenses / litres : null;
}

export function computeMarginPerLitre(pricePerLitre: number, costPerLitre: number): number {
  return pricePerLitre - costPerLitre;
}

export function classifyMargin(
  marginPerLitre: number,
  pricePerLitre: number,
  thresholds: Pick<Settings, 'greenMarginRatio' | 'yellowMarginRatio'>,
): MarginStatus {
  const ratio = marginPerLitre / pricePerLitre;
  if (ratio >= thresholds.greenMarginRatio - TOLERANCE) return 'verde';
  if (ratio >= thresholds.yellowMarginRatio - TOLERANCE) return 'amarelo';
  return 'vermelho';
}
