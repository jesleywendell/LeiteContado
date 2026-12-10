import type { Bulletin } from './bulletin';
import { formatMoney } from './format';
import { CATEGORY_IDS, CATEGORY_LABELS, type CategoryId } from './types';

/** Ration per litre this far above the neighbors' average is worth pointing out. */
export const RATION_EXCESS_LIMIT = 0.15;

export type TipKind = 'sem-leite' | 'sem-gastos' | 'racao-alta' | 'margem-negativa' | 'verde' | 'amarelo';

export type Tip = { kind: TipKind; text: string };

export function rationExcess(bulletin: Pick<Bulletin, 'rationPerLitre' | 'neighborsRationPerLitre'>): number | null {
  const { rationPerLitre, neighborsRationPerLitre } = bulletin;
  if (rationPerLitre === null || neighborsRationPerLitre === null) return null;
  return rationPerLitre / neighborsRationPerLitre - 1;
}

function biggestCategory(totals: Record<CategoryId, number>): string {
  const biggest = CATEGORY_IDS.reduce((best, id) => (totals[id] > totals[best] ? id : best));
  return CATEGORY_LABELS[biggest].toLowerCase();
}

/** Always exactly one tip, the most useful one for this fortnight. */
export function chooseTip(bulletin: Bulletin): Tip {
  const { litres, marginPerLitre, status, expensesByCategory } = bulletin;

  if (litres === 0) {
    return { kind: 'sem-leite', text: 'Ainda não há leite anotado nesta quinzena. Confira com o operador do tanque.' };
  }
  if (marginPerLitre === null) {
    return { kind: 'sem-gastos', text: 'Fale seus gastos para saber se está sobrando dinheiro em cada litro.' };
  }

  const excess = rationExcess(bulletin);
  if (excess !== null && excess > RATION_EXCESS_LIMIT) {
    return {
      kind: 'racao-alta',
      text: `Sua ração por litro está ${Math.round(excess * 100)}% acima da média dos vizinhos. Converse com a associação para comprar ração em grupo.`,
    };
  }
  if (status === 'vermelho') {
    return {
      kind: 'margem-negativa',
      text: `O gasto passou do que o leite pagou. Reveja as compras, começando por ${biggestCategory(expensesByCategory)}.`,
    };
  }
  if (status === 'verde') {
    return {
      kind: 'verde',
      text: `Está dando certo: sobram ${formatMoney(marginPerLitre)} por litro. Continue anotando e comprando com o mesmo cuidado.`,
    };
  }
  return {
    kind: 'amarelo',
    text: `Está sobrando pouco. Olhe primeiro o maior gasto, ${biggestCategory(expensesByCategory)}, e pesquise preço antes de comprar.`,
  };
}
