import { parseExpense, splitExpenses, type CompleteExpense, type ExpenseFailure } from './expense-parser';
import { tokenize } from './numbers';
import { takeSpokenDay } from './spoken-day';

export type Intent =
  | { kind: 'gastos'; expenses: CompleteExpense[] }
  | { kind: 'incompleto'; failure: ExpenseFailure }
  /** A question, a wish or a plan: nothing was paid yet. The expense is offered in case it was misread. */
  | { kind: 'nao-e-gasto'; expense: CompleteExpense | null };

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

function readExpenses(sentence: string, now: number): Intent {
  const several = splitExpenses(sentence, now);
  if (several.length > 0) return { kind: 'gastos', expenses: several };

  const parsed = parseExpense(sentence, now);
  return parsed.ok ? { kind: 'gastos', expenses: [parsed.expense] } : { kind: 'incompleto', failure: parsed };
}

function readUnpaid(sentence: string, now: number): Intent {
  const parsed = parseExpense(sentence, now);
  // The day said is when it will be paid; if it turns out to be paid already, it was not on a past one.
  return { kind: 'nao-e-gasto', expense: parsed.ok ? { ...parsed.expense, day: null } : null };
}

/**
 * Decides what the producer meant before anything is recorded: only money already
 * spent becomes an expense. Questions, wishes and plans never do.
 */
export function parseIntent(sentence: string, now = Date.now()): Intent {
  const tokens = tokenize(sentence);
  const said = tokens.map(({ plain }) => plain).join(' ');
  // The 5 of "dia 5" is not money spent.
  const { rest: undated } = takeSpokenDay(tokens, now);
  const saysAValue = undated.some(({ value }) => value !== null);

  if (BOUGHT.test(said) && saysAValue && !OPENS_ASKING.test(said)) return readExpenses(sentence, now);

  const isSupposition = OPENS_SUPPOSING.test(said) || SIMULATION.test(said);
  const isGoal = WISH.test(said) && GOAL_SUBJECT.test(said);
  if (isSupposition || isGoal) return { kind: 'nao-e-gasto', expense: null };

  const isUnpaid = sentence.includes('?') || QUESTION.test(said) || PLAN.test(said);
  return isUnpaid ? readUnpaid(sentence, now) : readExpenses(sentence, now);
}
