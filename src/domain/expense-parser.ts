import { MONEY_AFTER, toPlain, tokenize, type Token } from './numbers';
import { takeSpokenDay } from './spoken-day';
import type { CategoryId } from './types';

export type ParsedExpense = {
  item: string;
  quantity: number | null;
  unit: string | null;
  amount: number | null;
  category: CategoryId;
  /** The day said, as YYYY-MM-DD. Null when none was said, which means today. */
  day: string | null;
};

export type CompleteExpense = ParsedExpense & { amount: number };

export type ExpenseFailure = {
  ok: false;
  reason: 'not-understood' | 'missing-amount' | 'many-amounts';
  expense: ParsedExpense;
};

export type ExpenseParse = { ok: true; expense: CompleteExpense } | ExpenseFailure;

type Keyword = { words: string[]; label: string; category: CategoryId };

const DICTIONARY: Record<CategoryId, string[]> = {
  racao: [
    'Ração',
    'Farelo de milho',
    'Farelo de soja',
    'Farelo de trigo',
    'Farelo',
    'Milho',
    'Soja',
    'Silagem',
    'Capim',
    'Feno',
    'Palma',
    'Torta de algodão',
    'Concentrado',
    'Sorgo',
    'Ureia',
  ],
  'sal-mineral': ['Sal mineral', 'Sal proteinado', 'Sal', 'Mineral', 'Suplemento'],
  sanidade: [
    'Vacina',
    'Vermífugo',
    'Veterinário',
    'Veterinária',
    'Remédio',
    'Medicamento',
    'Antibiótico',
    'Carrapaticida',
    'Carrapato',
    'Mastite',
    'Injeção',
    'Consulta',
    'Inseminação',
    'Mata bicheira',
  ],
  energia: ['Conta de luz', 'Luz', 'Energia', 'Óleo diesel', 'Diesel', 'Gasolina', 'Combustível'],
  'mao-de-obra': ['Mão de obra', 'Diária', 'Vaqueiro', 'Ajudante', 'Peão', 'Ordenhador', 'Trabalhador', 'Salário'],
  outros: ['Arame', 'Balde', 'Corda', 'Cerca', 'Frete', 'Transporte', 'Água', 'Limpeza', 'Detergente'],
};

const KEYWORDS: Keyword[] = Object.entries(DICTIONARY).flatMap(([category, labels]) =>
  labels.map((label) => ({ words: toPlain(label).split(' '), label, category: category as CategoryId })),
);

const UNIT_WORDS = new Set(
  'saco sacos saca sacas quilo quilos kg litro litros l dose doses frasco frascos vidro vidros caixa caixas diaria diarias fardo fardos rolo rolos unidade unidades tonelada toneladas carrada carradas lata latas pacote pacotes balde baldes'.split(
    ' ',
  ),
);

const PRICE_BEFORE = new Set(['por', 'a', 'deu', 'custou', 'custaram', 'foi', 'paguei', 'gastei', 'pagamos', 'gastamos']);
const FILLER_WORDS = new Set([
  ...PRICE_BEFORE,
  ...MONEY_AFTER,
  ...'comprei compramos de do da dos das com no na nos nas o as os ao aos r$ hoje ontem para pra pro em e que mais cada total centavos meu minha'.split(
    ' ',
  ),
]);

/** Above this, a number right before an item name is a price ("150 veterinário"), not a count. */
const MAX_ITEM_COUNT = 20;

/** Words that may start another expense in the same sentence. */
const CONNECTORS = new Set(['e', 'mais', 'tambem']);
/** "e no sal, 40" announces a new amount; "e vermífugo" only lengthens the item list. */
const PHRASE_OPENERS = new Set(['na', 'no', 'nas', 'nos', 'com', 'de', 'do', 'da', 'em', 'para', 'pra', 'pro', 'o', 'a']);

type Amount = { value: number; isUnitPrice: boolean };
type Measure = { quantity: number; unit: string | null };

const plainAt = (tokens: Token[], index: number): string => tokens[index]?.plain ?? '';

const matchesWord = (token: string, word: string): boolean =>
  token === word || token === `${word}s` || token === `${word}es`;

function keywordAt(tokens: Token[], index: number): Keyword | undefined {
  return KEYWORDS.filter(({ words }) =>
    words.every((word, offset) => matchesWord(plainAt(tokens, index + offset), word)),
  ).sort((a, b) => b.words.length - a.words.length)[0];
}

function findKeyword(tokens: Token[]): Keyword | undefined {
  const index = tokens.findIndex((_, position) => keywordAt(tokens, position));
  return index < 0 ? undefined : keywordAt(tokens, index);
}

/** "2 sacos", "meio saco", "2 sacos e meio" or "3 vacinas". */
function measureAt(tokens: Token[], index: number): Measure | null {
  const token = tokens[index];
  const next = plainAt(tokens, index + 1);
  const value = token?.plain === 'meio' || token?.plain === 'meia' ? 0.5 : (token?.value ?? null);
  if (value === null) return null;

  if (UNIT_WORDS.has(next)) {
    const hasHalf = plainAt(tokens, index + 2) === 'e' && plainAt(tokens, index + 3) === 'meio';
    return { quantity: hasHalf ? value + 0.5 : value, unit: tokens[index + 1]?.text ?? null };
  }
  const countsAnItem = value <= MAX_ITEM_COUNT && keywordAt(tokens, index + 1) !== undefined;
  return countsAnItem ? { quantity: value, unit: null } : null;
}

/** "90 reais cada" or "cada um a 90": the number is the price of one unit. */
function isUnitPrice(tokens: Token[], index: number): boolean {
  const after = [1, 2].some((offset) => plainAt(tokens, index + offset) === 'cada');
  const before = [1, 2, 3, 4].some((offset) => {
    const following = plainAt(tokens, index - offset + 1);
    return plainAt(tokens, index - offset) === 'cada' && (following === 'um' || UNIT_WORDS.has(following));
  });
  return after || before;
}

function centsAfter(tokens: Token[], index: number): number {
  const cents = tokens[index + 3]?.value ?? 0;
  const isCents = plainAt(tokens, index + 2) === 'e' && plainAt(tokens, index + 4) === 'centavos';
  return isCents ? cents / 100 : 0;
}

/** Numbers said with "reais", "R$" or "conto". */
function findMoney(tokens: Token[]): Amount[] {
  return tokens.flatMap((token, index) => {
    const isMoney = plainAt(tokens, index - 1) === 'r$' || MONEY_AFTER.has(plainAt(tokens, index + 1));
    if (token.value === null || !isMoney) return [];
    return [{ value: token.value + centsAfter(tokens, index), isUnitPrice: isUnitPrice(tokens, index) }];
  });
}

/** The first value said, as money: "400 reais", "1,80" or "20 centavos". */
export function spokenValue(tokens: Token[]): number | null {
  const money = findMoney(tokens)[0];
  if (money) return money.value;

  const index = tokens.findIndex(({ plain, value }) => value !== null && plain !== 'um' && plain !== 'uma');
  const value = tokens[index]?.value ?? null;
  return value !== null && plainAt(tokens, index + 1) === 'centavos' ? value / 100 : value;
}

export const mentionsExpenseItem = (tokens: Token[]): boolean => findKeyword(tokens) !== undefined;

/** When no currency was said ("ração por 180"), pick the number that reads as a price. */
function findBarePrices(tokens: Token[]): Amount[] {
  const prices = tokens.flatMap((token, index) => {
    const isArticle = token.plain === 'um' || token.plain === 'uma';
    const isCents = plainAt(tokens, index + 1) === 'centavos';
    if (token.value === null || isArticle || isCents || measureAt(tokens, index)) return [];
    return [
      {
        value: token.value,
        isUnitPrice: isUnitPrice(tokens, index),
        isIntroduced: PRICE_BEFORE.has(plainAt(tokens, index - 1)),
      },
    ];
  });

  const introduced = prices.filter((price) => price.isIntroduced);
  return introduced.length > 0 ? introduced : prices.slice(-1);
}

function resolveAmount(amounts: Amount[], quantity: number | null): number | null | 'many' {
  if (amounts.length === 0) return null;
  const totals = amounts.filter((amount) => !amount.isUnitPrice);
  if (totals.length === 1) return totals[0]?.value ?? null;
  if (totals.length > 1 || amounts.length > 1) return 'many';
  return (amounts[0]?.value ?? 0) * (quantity ?? 1);
}

function describeItem(tokens: Token[]): string {
  const words = tokens
    .filter(({ plain, value }) => value === null && !FILLER_WORDS.has(plain) && !UNIT_WORDS.has(plain))
    .slice(0, 3)
    .map(({ text }) => text)
    .join(' ');
  return words ? `${words.charAt(0).toUpperCase()}${words.slice(1)}` : 'Outro gasto';
}

function parseTokens(spoken: Token[], now: number): ExpenseParse {
  const { day, rest: tokens } = takeSpokenDay(spoken, now);
  const keyword = findKeyword(tokens);
  const measure = tokens.map((_, index) => measureAt(tokens, index)).find((found) => found !== null) ?? null;
  const money = findMoney(tokens);
  const amount = resolveAmount(money.length > 0 ? money : findBarePrices(tokens), measure?.quantity ?? null);

  const expense: ParsedExpense = {
    item: keyword?.label ?? describeItem(tokens),
    quantity: measure?.quantity ?? null,
    unit: measure?.unit ?? null,
    amount: typeof amount === 'number' && amount > 0 ? amount : null,
    category: keyword?.category ?? 'outros',
    day,
  };

  if (amount === 'many') return { ok: false, reason: 'many-amounts', expense };
  if (expense.amount !== null) return { ok: true, expense: { ...expense, amount: expense.amount } };
  const reason = keyword || measure ? 'missing-amount' : 'not-understood';
  return { ok: false, reason, expense };
}

/** Understands sentences such as "ontem comprei 2 sacos de ração por 180 reais". */
export function parseExpense(sentence: string, now = Date.now()): ExpenseParse {
  return parseTokens(tokenize(sentence), now);
}

/** Cuts a sentence before each connector, keeping the connector with what follows it. */
function clausesOf(sentence: string): Token[][] {
  return sentence.split(/;|[.,](?=\s)/).flatMap((part) => {
    const tokens = tokenize(part);
    const cuts = tokens.flatMap((token, index) => {
      // "2 sacos e meio" and "45 reais e 50 centavos" are still the same expense.
      const continuesValue =
        ['meio', 'meia'].includes(plainAt(tokens, index + 1)) || plainAt(tokens, index + 2) === 'centavos';
      return index > 0 && CONNECTORS.has(token.plain) && !continuesValue ? [index] : [];
    });
    return [0, ...cuts].map((start, position) => tokens.slice(start, cuts[position] ?? tokens.length));
  });
}

/**
 * Both expenses of "ração por 600 reais e 80 de combustível". Empty unless two or
 * more were said, each with a known item and its own value: when in doubt, the
 * sentence is read as a single expense.
 */
export function splitExpenses(sentence: string, now = Date.now()): CompleteExpense[] {
  const expenses: CompleteExpense[] = [];
  const daysSaid = new Set<string>();
  let latestDay: string | null = null;
  let pending: Token[] = [];

  for (const spoken of clausesOf(sentence)) {
    const { day, rest: clause } = takeSpokenDay(spoken, now);
    if (day) {
      daysSaid.add(day);
      latestDay = day;
    }
    const isNumberless = clause.every(({ value }) => value === null);
    const opening = clause.find(({ plain }) => !CONNECTORS.has(plain))?.plain ?? '';
    if (expenses.length > 0 && pending.length === 0 && isNumberless && !PHRASE_OPENERS.has(opening)) continue;

    pending = [...pending, ...clause];
    const parsed = parseTokens(pending, now);
    if (parsed.ok && mentionsExpenseItem(pending)) {
      // A day holds for what follows it, until another is said.
      expenses.push({ ...parsed.expense, day: latestDay });
      pending = [];
    }
  }

  const leftsAValueOut = pending.some(({ value }) => value !== null);
  if (expenses.length < 2 || leftsAValueOut) return [];

  // The only day said is the day of everything, wherever it was said.
  const [onlyDay, ...otherDays] = daysSaid;
  return onlyDay && otherDays.length === 0 ? expenses.map((expense) => ({ ...expense, day: onlyDay })) : expenses;
}
