import { formatMoney } from './format';
import { monthLabel, type MonthId } from './month';
import type { MonthComparison } from './comparison';
import { CATEGORY_LABELS, type CategoryId, type Expense } from './types';

/** What the app says, in the words both shown and read aloud. */
export type Reply = readonly string[];

export const NOT_AN_EXPENSE_REPLY: Reply = [
  'Isso não parece um gasto que já foi pago, então não anotei.',
  'Quando pagar, diga o que comprou e quanto custou.',
];

const lowerCase = (category: CategoryId): string => CATEGORY_LABELS[category].toLowerCase();

const standingSentence = ({ standing, difference }: MonthComparison): string => {
  if (standing === 'acima') return `Você gastou ${formatMoney(difference)} a mais que a média.`;
  if (standing === 'abaixo') return `Você gastou ${formatMoney(-difference)} a menos que a média.`;
  return 'Você está perto da média da comunidade.';
};

/** The whole month against the community: how much, how it stands, and where it differs most. */
export function replyToMonth(month: MonthId, comparison: MonthComparison): Reply {
  const { mine, average, othersCount, biggestExcess } = comparison;
  return [
    `Em ${monthLabel(month)} você gastou ${formatMoney(mine)}. A média dos outros ${othersCount} produtores foi ${formatMoney(average)}.`,
    standingSentence(comparison),
    ...(biggestExcess
      ? [
          `Sua maior diferença está em ${lowerCase(biggestExcess.category)}: ${formatMoney(biggestExcess.difference)} a mais que a média.`,
          'Vale perguntar aos vizinhos onde e como compram.',
        ]
      : []),
  ];
}

/** Confirms the expense and shows where its category stands this month. */
export function replyToExpense(
  expense: Pick<Expense, 'item' | 'amount' | 'category'>,
  monthSpent: number,
  communityAverage: number | null,
): Reply {
  const label = lowerCase(expense.category);
  return [
    `Anotei ${formatMoney(expense.amount)} de ${expense.item.toLowerCase()}.`,
    `Neste mês, em ${label}, você já gastou ${formatMoney(monthSpent)}.`,
    ...(communityAverage === null ? [] : [`A média dos outros produtores é ${formatMoney(communityAverage)}.`]),
  ];
}
