import type { Bulletin } from './bulletin';
import { formatMoney, formatNumber } from './format';
import { fortnightLabel, fortnightOf } from './fortnight';
import { describeProgress, goalTitle, measureGoal } from './goal';
import { comparePrice } from './price-comparison';
import { simulate, type Scenario } from './simulation';
import { CATEGORY_LABELS, type Expense, type Goal } from './types';

/** What the app answers, in the words both shown and read aloud. */
export type Reply = { isAlert: boolean; sentences: string[] };

export const PLANNED_PURCHASE_REPLY: Reply = {
  isAlert: false,
  sentences: [
    'Isso parece uma compra que ainda não foi feita, então não anotei.',
    'Quando comprar, fale quanto custou.',
  ],
};

const plain = (...sentences: string[]): Reply => ({ isAlert: false, sentences });

const leftover = (value: number, [left, missing]: [string, string]): string =>
  `${value < 0 ? missing : left} ${formatMoney(Math.abs(value))}`;

function categoryTotal(expense: Expense, history: readonly Expense[]): number {
  return history
    .filter(
      (other) =>
        other.producerId === expense.producerId &&
        other.category === expense.category &&
        fortnightOf(other.spentAt) === fortnightOf(expense.spentAt),
    )
    .reduce((total, other) => total + other.amount, 0);
}

/** Confirms the expense and adds the most useful thing known about it, if anything. */
export function replyToExpense(expense: Expense, history: readonly Expense[], goal: Goal | null): Reply {
  const confirmation = `Anotei ${formatMoney(expense.amount)} de ${expense.item.toLowerCase()}.`;
  const comparison = comparePrice(expense, history);

  if (!comparison) {
    const total = categoryTotal(expense, history);
    if (total <= expense.amount) return plain(confirmation);
    const label = CATEGORY_LABELS[expense.category];
    return plain(confirmation, `Em “${label}”, já são ${formatMoney(total)} na quinzena.`);
  }

  const { direction, unit, unitPrice, previousUnitPrice, difference } = comparison;
  const prices = `${formatMoney(unitPrice)} por ${unit}. Da última vez, foi ${formatMoney(previousUnitPrice)}.`;
  if (direction === 'caiu') {
    return plain(confirmation, `Boa compra: saiu ${prices}`, `São ${formatMoney(difference)} a menos.`);
  }

  return {
    isAlert: true,
    sentences: [
      confirmation,
      `Saiu ${prices}`,
      `São ${formatMoney(difference)} a mais nesta compra.`,
      'Confira se é do mesmo tamanho e pesquise preço antes da próxima.',
      ...(goal ? [`Isso pesa na sua meta: ${goalTitle(goal)}.`] : []),
    ],
  };
}

/** One answer for several expenses saved together, without repeating advice. */
export function mergeReplies(replies: readonly Reply[]): Reply {
  return {
    isAlert: replies.some(({ isAlert }) => isAlert),
    sentences: [...new Set(replies.flatMap(({ sentences }) => sentences))],
  };
}

export function replyToSimulation(bulletin: Bulletin, scenario: Scenario | null, goal: Goal | null): Reply {
  if (!scenario) {
    return plain(
      'Consigo fazer a conta com o preço do leite ou com um gasto a mais.',
      'Diga o valor, por exemplo: “e se o leite cair 20 centavos?”',
    );
  }
  const simulated = simulate(bulletin, scenario);
  if (!simulated) return plain('Faltam leite ou gastos anotados na quinzena para fazer essa conta.');

  const change = {
    'mudanca-preco': () => `Com o litro a ${formatMoney(simulated.pricePerLitre)}`,
    'novo-preco': () => `Com o litro a ${formatMoney(simulated.pricePerLitre)}`,
    'mudanca-gasto': () => {
      const difference = simulated.totalExpenses - bulletin.totalExpenses;
      return `Gastando ${formatMoney(Math.abs(difference))} a ${difference < 0 ? 'menos' : 'mais'}`;
    },
  }[scenario.kind]();

  const before = leftover(bulletin.revenue - bulletin.totalExpenses, ['sobraram', 'faltaram']);
  const after = leftover(simulated.revenue - simulated.totalExpenses, ['sobrariam', 'faltariam']);
  const reaches = goal && measureGoal(goal, simulated).isReached;

  return plain(
    'É só uma conta: nada foi anotado.',
    `Na quinzena de ${fortnightLabel(bulletin.fortnightId)}, ${before}.`,
    `${change}, ${after}.`,
    ...(goal ? [`Com isso, sua meta ${reaches ? 'ainda' : 'não'} seria alcançada.`] : []),
  );
}

/** Answers "quanto sobrou?" with the last payment and what is recorded so far. */
export function replyToQuestion(lastClosed: Bulletin, running: Bulletin, goal: Goal | null): Reply {
  const sentences: string[] = [];

  if (lastClosed.isClosed && lastClosed.costPerLitre !== null) {
    const value = leftover(lastClosed.revenue - lastClosed.totalExpenses, ['sobraram', 'faltaram']);
    sentences.push(`Na quinzena de ${fortnightLabel(lastClosed.fortnightId)}, ${value}.`);
  }
  if (!running.isClosed) {
    sentences.push(
      `Nesta quinzena, até agora: ${formatNumber(running.litres)} litros entregues e ${formatMoney(running.totalExpenses)} de gastos anotados.`,
    );
  }
  if (goal) sentences.push(`Sua meta é ${goalTitle(goal)}.`, describeProgress(goal, lastClosed));

  return plain(...sentences);
}
