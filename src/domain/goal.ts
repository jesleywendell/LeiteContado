import type { Bulletin } from './bulletin';
import { formatMoney } from './format';
import type { Goal } from './types';

export type GoalFigures = Pick<Bulletin, 'revenue' | 'totalExpenses' | 'costPerLitre'>;

type GoalProgress = {
  /** Null without milk or expenses: an empty fortnight must not look like success. */
  current: number | null;
  isReached: boolean;
  /** Reais still missing to reach the target. */
  gap: number;
  /** From 0 to 1, for the progress bar. */
  share: number;
};

const toCents = (value: number): number => Math.round(value * 100);

export function measureGoal({ kind, target }: Goal, figures: GoalFigures): GoalProgress {
  const { revenue, totalExpenses, costPerLitre } = figures;
  if (costPerLitre === null) return { current: null, isReached: false, gap: 0, share: 0 };

  const current = kind === 'sobra' ? revenue - totalExpenses : costPerLitre;
  // Compared in cents, so the screen never says "R$ 0,00 missing".
  const isReached = kind === 'sobra' ? toCents(current) >= toCents(target) : toCents(current) <= toCents(target);
  const ratio = kind === 'sobra' ? current / target : target / current;

  return {
    current,
    isReached,
    gap: isReached ? 0 : Math.abs(current - target),
    share: isReached ? 1 : Math.min(Math.max(ratio, 0), 1),
  };
}

export function goalTitle({ kind, target }: Goal): string {
  return kind === 'sobra'
    ? `sobrar ${formatMoney(target)} na quinzena`
    : `o litro custar no máximo ${formatMoney(target)}`;
}

/** Where the goal stands in one fortnight. A running one is reported, never judged. */
export function describeProgress(goal: Goal, bulletin: GoalFigures & Pick<Bulletin, 'isClosed'>): string {
  const { current, isReached, gap } = measureGoal(goal, bulletin);
  if (current === null) return 'Ainda faltam leite ou gastos anotados para medir.';

  const amount = formatMoney(Math.abs(current));
  if (goal.kind === 'custo') {
    if (!bulletin.isClosed) return `Até agora, o litro está custando ${amount}. A quinzena ainda não fechou.`;
    return isReached
      ? `Meta alcançada: o litro custou ${amount}.`
      : `O litro custou ${amount}, ${formatMoney(gap)} acima da meta.`;
  }

  if (!bulletin.isClosed) {
    return `Até agora, ${current < 0 ? 'faltam' : 'sobram'} ${amount}. A quinzena ainda não fechou.`;
  }
  if (isReached) return `Meta alcançada: sobraram ${amount}.`;
  return `${current < 0 ? 'Faltaram' : 'Sobraram'} ${amount}. Para a meta, faltaram ${formatMoney(gap)}.`;
}
