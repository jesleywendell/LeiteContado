import type { MonthId } from './month';

export const CATEGORY_IDS = ['racao', 'sal-mineral', 'sanidade', 'energia', 'mao-de-obra', 'outros'] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  racao: 'Ração',
  'sal-mineral': 'Sal mineral',
  sanidade: 'Veterinário e remédios',
  energia: 'Energia e combustível',
  'mao-de-obra': 'Mão de obra',
  outros: 'Outros',
};

/** One value per category. Adding a category makes this fail to compile until it is handled. */
export function perCategory<Value>(valueOf: (category: CategoryId) => Value): Record<CategoryId, Value> {
  return {
    racao: valueOf('racao'),
    'sal-mineral': valueOf('sal-mineral'),
    sanidade: valueOf('sanidade'),
    energia: valueOf('energia'),
    'mao-de-obra': valueOf('mao-de-obra'),
    outros: valueOf('outros'),
  };
}

export type Expense = {
  id: number;
  item: string;
  quantity: number | null;
  unit: string | null;
  amount: number;
  category: CategoryId;
  spentAt: number;
};

export type NewRecord<Stored extends { id: number }> = Omit<Stored, 'id'>;

export type Profile = {
  name: string;
  /** Normalized code of the community the producer compares with. Null until one is joined. */
  communityCode: string | null;
  /** Tells the server that a sync comes from this phone. Never shown, never shared. */
  deviceKey: string;
  /** Fictitious data loaded for a presentation. */
  isDemo: boolean;
};

/** What the other producers of a month spent, as the server told at the last sync. */
export type CommunityMonth = {
  /** How many other producers are in the average. */
  others: number;
  /** Reais per producer, in every category. */
  average: Record<CategoryId, number>;
};

export type CommunityAverages = {
  communityName: string;
  syncedAt: number;
  months: Record<MonthId, CommunityMonth>;
};

/** An error whose message is plain Portuguese, safe to show on screen. */
export class UserError extends Error {
  override name = 'UserError';
}
