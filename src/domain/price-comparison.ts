import { toPlain } from './numbers';
import type { Expense } from './types';

/** A change this big in the price of the same thing is worth saying out loud. */
export const PRICE_CHANGE_LIMIT = 0.1;

const SINGULAR_UNITS: Record<string, string> = {
  saco: 'saco',
  sacos: 'saco',
  saca: 'saco',
  sacas: 'saco',
  quilo: 'quilo',
  quilos: 'quilo',
  kg: 'quilo',
  litro: 'litro',
  litros: 'litro',
  l: 'litro',
  dose: 'dose',
  doses: 'dose',
  frasco: 'frasco',
  frascos: 'frasco',
  vidro: 'vidro',
  vidros: 'vidro',
  caixa: 'caixa',
  caixas: 'caixa',
  diaria: 'diária',
  diarias: 'diária',
  fardo: 'fardo',
  fardos: 'fardo',
  rolo: 'rolo',
  rolos: 'rolo',
  tonelada: 'tonelada',
  toneladas: 'tonelada',
  carrada: 'carrada',
  carradas: 'carrada',
  lata: 'lata',
  latas: 'lata',
  pacote: 'pacote',
  pacotes: 'pacote',
  balde: 'balde',
  baldes: 'balde',
};

export type PriceComparison = {
  direction: 'subiu' | 'caiu';
  unit: string;
  unitPrice: number;
  previousUnitPrice: number;
  /** Reais this purchase cost above or below the previous price, always positive. */
  difference: number;
};

const singularUnit = (unit: string | null): string => SINGULAR_UNITS[toPlain(unit ?? '')] ?? 'unidade';

const sameThing = (a: Expense, b: Expense): boolean =>
  toPlain(a.item.trim()) === toPlain(b.item.trim()) && singularUnit(a.unit) === singularUnit(b.unit);

/** Compares the unit price with the last time this producer bought the same item in the same unit. */
export function comparePrice(expense: Expense, history: readonly Expense[]): PriceComparison | null {
  const { id, producerId, quantity, amount, spentAt } = expense;
  if (!quantity || quantity <= 0) return null;

  const previous = history
    .filter(
      (other) =>
        other.producerId === producerId &&
        other.quantity !== null &&
        other.quantity > 0 &&
        sameThing(other, expense) &&
        (other.spentAt < spentAt || (other.spentAt === spentAt && other.id < id)),
    )
    .sort((a, b) => b.spentAt - a.spentAt || b.id - a.id)[0];
  if (!previous?.quantity) return null;

  const unitPrice = amount / quantity;
  const previousUnitPrice = previous.amount / previous.quantity;
  const change = unitPrice / previousUnitPrice - 1;
  if (Math.abs(change) < PRICE_CHANGE_LIMIT - Number.EPSILON) return null;

  return {
    direction: change > 0 ? 'subiu' : 'caiu',
    unit: singularUnit(expense.unit),
    unitPrice,
    previousUnitPrice,
    difference: Math.abs(unitPrice - previousUnitPrice) * quantity,
  };
}
