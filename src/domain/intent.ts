import {
  parseExpense,
  splitExpenses,
  spokenValue,
  type CompleteExpense,
  type ExpenseFailure,
} from './expense-parser';
import { tokenize, type Token } from './numbers';
import { parseScenario, type Scenario } from './simulation';
import { takeSpokenDay } from './spoken-day';
import type { GoalKind } from './types';

export type SpokenGoal = {
  kind: GoalKind | null;
  /** Already per fortnight. */
  target: number | null;
  /** The producer said "por mês", so the target was halved. */
  wasMonthly: boolean;
};

export type Intent =
  | { kind: 'gastos'; expenses: CompleteExpense[] }
  | { kind: 'incompleto'; failure: ExpenseFailure }
  | { kind: 'meta'; goal: SpokenGoal }
  | { kind: 'simulacao'; scenario: Scenario | null }
  /** The expense is offered as a way out, in case the sentence was misread. */
  | { kind: 'pergunta'; expense: CompleteExpense | null }
  | { kind: 'compra-futura'; expense: CompleteExpense | null };

const BOUGHT = /\b(comprei|compramos|gastei|gastamos|paguei|pagamos)\b/;
const OPENS_ASKING = /^(e |mas |entao )?(se|quanto|quantos|qual|como|quando)\b/;
const OPENS_SUPPOSING = /^(e |mas |entao )?se\b/;
const SIMULATION =
  /\bse\b.*\b(gastar|gastasse|comprar|comprasse|pagar|pagasse|cair|caisse|baixar|baixasse|diminuir|diminuisse|subir|subisse|aumentar|aumentasse|for|ficar|ficasse)\b/;
const QUESTION =
  /^(e |mas |entao )?(quanto|quantos|qual|como|quando)\b|\bquanto (que )?(eu )?(ja )?(sobr|gast|falt|receb|tenho|vou|vai|esta|estou|ta\b|to\b)/;
const WISH = /\b(quero|queria|gostaria|pretendo|meta|objetivo)\b/;
const GOAL_SUBJECT = /\b(sobrar|que sobre|guardar|juntar|economizar|gastar menos|custar|custe|custo|meta|objetivo)\b/;
const PLAN =
  /\b(preciso|precisamos|vou|vamos|quero|queria|pretendo|tenho que|pensando em|penso em)\b( \w+){0,2}? (comprar|pagar|gastar)\b/;
const PER_MONTH = /\b(mes|mensal)\b/;

function readGoal(tokens: Token[], said: string): SpokenGoal {
  let kind: GoalKind | null = null;
  if (/\b(custar|custe|custo)\b/.test(said)) kind = 'custo';
  else if (/\b(sobrar|que sobre|guardar|juntar)\b/.test(said)) kind = 'sobra';

  const value = kind === null ? null : spokenValue(tokens);
  const wasMonthly = kind === 'sobra' && value !== null && PER_MONTH.test(said);
  return { kind, target: wasMonthly ? value / 2 : value, wasMonthly };
}

function readExpenses(sentence: string, now: number): Intent {
  const several = splitExpenses(sentence, now);
  if (several.length > 0) return { kind: 'gastos', expenses: several };

  const parsed = parseExpense(sentence, now);
  return parsed.ok ? { kind: 'gastos', expenses: [parsed.expense] } : { kind: 'incompleto', failure: parsed };
}

function spendingIn(sentence: string, now: number): CompleteExpense | null {
  const parsed = parseExpense(sentence, now);
  return parsed.ok ? parsed.expense : null;
}

/**
 * Decides what the producer meant before anything is recorded: only money already
 * spent becomes an expense. Questions, wishes and plans never do.
 */
export function parseIntent(sentence: string, now = Date.now()): Intent {
  const tokens = tokenize(sentence);
  const said = tokens.map(({ plain }) => plain).join(' ');
  // The 5 of "dia 5" is neither money spent nor the target of a goal.
  const { rest: undated } = takeSpokenDay(tokens, now);
  const saysAValue = undated.some(({ value }) => value !== null);

  if (BOUGHT.test(said) && saysAValue && !OPENS_ASKING.test(said)) return readExpenses(sentence, now);
  if (OPENS_SUPPOSING.test(said) || SIMULATION.test(said)) return { kind: 'simulacao', scenario: parseScenario(sentence) };
  if (sentence.includes('?') || QUESTION.test(said)) return { kind: 'pergunta', expense: spendingIn(sentence, now) };
  if (WISH.test(said) && GOAL_SUBJECT.test(said)) return { kind: 'meta', goal: readGoal(undated, said) };
  if (PLAN.test(said)) {
    const planned = spendingIn(sentence, now);
    // The day said is when it will be bought; if it turns out to be paid, it was not on a past one.
    return { kind: 'compra-futura', expense: planned && { ...planned, day: null } };
  }
  return readExpenses(sentence, now);
}
