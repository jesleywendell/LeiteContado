export const CATEGORY_LABELS = {
  racao: 'Ração',
  'sal-mineral': 'Sal mineral',
  sanidade: 'Veterinário e remédios',
  energia: 'Energia e combustível',
  'mao-de-obra': 'Mão de obra',
  outros: 'Outros',
} as const;

export type CategoryId = keyof typeof CATEGORY_LABELS;

export const CATEGORY_IDS: readonly CategoryId[] = [
  'racao',
  'sal-mineral',
  'sanidade',
  'energia',
  'mao-de-obra',
  'outros',
];

export type Producer = {
  id: number;
  name: string;
};

export type Delivery = {
  id: number;
  producerId: number;
  litres: number;
  deliveredAt: number;
};

export type Expense = {
  id: number;
  producerId: number;
  item: string;
  quantity: number | null;
  unit: string | null;
  amount: number;
  category: CategoryId;
  spentAt: number;
  photo: Blob | null;
};

/** What the producer wants to reach in a fortnight: money left over, or a cheaper litre. */
export type GoalKind = 'sobra' | 'custo';

export type Goal = {
  producerId: number;
  kind: GoalKind;
  /** Reais: the least left over, or the most one litre may cost. */
  target: number;
};

export type Settings = {
  associationName: string;
  pricePerLitre: number;
  /** Margin, as a share of the price, from which the light is green. */
  greenMarginRatio: number;
  /** Margin, as a share of the price, from which the light is yellow. Below it, red. */
  yellowMarginRatio: number;
};

export type Closure = {
  fortnightId: string;
  closedAt: number;
  pricePerLitre: number;
};

export type CowRecord = {
  id: number;
  producerId: number;
  /** Local day, as YYYY-MM-DD. */
  date: string;
  cowName: string;
  litres: number;
  rationKg: number | null;
};

export type NewRecord<Stored extends { id: number }> = Omit<Stored, 'id'>;

/** An error whose message is plain Portuguese, safe to show on screen. */
export class UserError extends Error {
  override name = 'UserError';
}
