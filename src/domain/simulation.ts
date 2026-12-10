import type { Bulletin } from './bulletin';
import { mentionsExpenseItem, parseExpense, spokenValue } from './expense-parser';
import type { GoalFigures } from './goal';
import { tokenize } from './numbers';

export type Scenario =
  | { kind: 'mudanca-preco'; change: number }
  | { kind: 'novo-preco'; price: number }
  | { kind: 'mudanca-gasto'; change: number };

const MILK = /\b(leite|litro|preco)\b/;
const PRICE_FALLS = /\b(cair|caisse|baixar|baixasse|diminuir|diminuisse)\b/;
const PRICE_RISES = /\b(subir|subisse|aumentar|aumentasse)\b/;
const PRICE_BECOMES = /\b(for|ficar|ficasse)\b|\b(para|pra|a) (r\$ )?\d/;
const SPENDING = /\b(gastar|gastasse|comprar|comprasse|pagar|pagasse)\b/;
const LESS = /(?<!pelo )\bmenos\b/;

function parsePriceScenario(said: string, value: number): Scenario | null {
  if (PRICE_BECOMES.test(said)) return { kind: 'novo-preco', price: value };
  if (PRICE_FALLS.test(said)) return { kind: 'mudanca-preco', change: -value };
  return PRICE_RISES.test(said) ? { kind: 'mudanca-preco', change: value } : null;
}

/** Understands "e se o leite cair 20 centavos?" and "se eu gastar mais 300 reais". */
export function parseScenario(sentence: string): Scenario | null {
  const tokens = tokenize(sentence);
  const said = tokens.map(({ plain }) => plain).join(' ');
  // The digits stand for the numbers, so that "para dois e trinta" reads as "para 2.3".
  const written = tokens.map(({ plain, value }) => value ?? plain).join(' ');

  // "o preço da ração" is about a purchase, not about the milk.
  if (MILK.test(said) && !mentionsExpenseItem(tokens)) {
    const value = spokenValue(tokens);
    return value === null ? null : parsePriceScenario(written, value);
  }

  const { amount } = parseExpense(sentence).expense;
  if (!SPENDING.test(said) || amount === null) return null;
  return { kind: 'mudanca-gasto', change: LESS.test(said) ? -amount : amount };
}

/** The fortnight as it would have been. Nothing is written anywhere. */
export function simulate(bulletin: Bulletin, scenario: Scenario): (GoalFigures & { pricePerLitre: number }) | null {
  const { litres, costPerLitre, pricePerLitre, totalExpenses } = bulletin;
  if (costPerLitre === null) return null;

  let price = pricePerLitre;
  let expenses = totalExpenses;
  if (scenario.kind === 'novo-preco') price = scenario.price;
  if (scenario.kind === 'mudanca-preco') price += scenario.change;
  if (scenario.kind === 'mudanca-gasto') expenses += scenario.change;

  const newPrice = Math.max(price, 0);
  const newExpenses = Math.max(expenses, 0);
  return {
    pricePerLitre: newPrice,
    revenue: litres * newPrice,
    totalExpenses: newExpenses,
    costPerLitre: newExpenses / litres,
  };
}
