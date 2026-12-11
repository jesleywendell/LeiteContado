import { toDayKey } from './format';
import { MONEY_AFTER, type Token } from './numbers';

/** Words of the sentence that name a day. `date` is null for a day that does not exist. */
type Phrase = { length: number; date: Date | null };

const WEEKDAYS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const MONTHS = [
  'janeiro',
  'fevereiro',
  'marco',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const RELATIVE_DAYS = [
  { words: ['antes', 'de', 'ontem'], daysAgo: 2 },
  { words: ['anteontem'], daysAgo: 2 },
  { words: ['ontem'], daysAgo: 1 },
  { words: ['hoje'], daysAgo: 0 },
];

/** "segunda" to "sexta" also count things: "a segunda dose" is not a Monday. */
const WORDS_BEFORE_ORDINAL = new Set(['a', 'uma', 'de']);
const WORDS_AFTER_ORDINAL = new Set(['dose', 'parcela', 'prestacao', 'vez', 'aplicacao', 'parte', 'remessa']);

/** Dropped together with the day they introduce: "na sexta", "foi ontem". */
const LEAD_WORDS = new Set('em no na de do da nesta nessa esta essa ultima ultimo foi'.split(' '));

const SLASH_DATE = /^(\d{1,2})\/(\d{1,2})$/;

const plainAt = (tokens: Token[], index: number): string => tokens[index]?.plain ?? '';

const wordsAt = (tokens: Token[], index: number, words: string[]): boolean =>
  words.every((word, offset) => plainAt(tokens, index + offset) === word);

const daysBefore = (today: Date, count: number): Date =>
  new Date(today.getFullYear(), today.getMonth(), today.getDate() - count, 12);

/** Null when the month has no such day, as in "31 de novembro". */
function calendarDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month, day, 12);
  return date.getDate() === day ? date : null;
}

/** An expense already happened, so a date without a year is the latest one gone by. */
function latestInMonth(day: number, month: number, today: Date): Date | null {
  const thisYear = calendarDate(today.getFullYear(), month, day);
  return thisYear && thisYear <= today ? thisYear : calendarDate(today.getFullYear() - 1, month, day);
}

function latestDayOfAnyMonth(day: number, today: Date): Date | null {
  for (let monthsBack = 0; monthsBack < 12; monthsBack += 1) {
    const date = calendarDate(today.getFullYear(), today.getMonth() - monthsBack, day);
    if (date && date <= today) return date;
  }
  return null;
}

function relativeDayAt(tokens: Token[], index: number, today: Date): Phrase | null {
  const found = RELATIVE_DAYS.find(({ words }) => wordsAt(tokens, index, words));
  return found ? { length: found.words.length, date: daysBefore(today, found.daysAgo) } : null;
}

/** "há 3 dias", "faz uns 3 dias" or "3 dias atrás". */
function daysAgoAt(tokens: Token[], index: number, today: Date): Phrase | null {
  const opens = ['ha', 'faz'].includes(plainAt(tokens, index));
  let at = opens ? index + 1 : index;
  if (opens && plainAt(tokens, at) === 'uns') at += 1;

  const count = tokens[at]?.value ?? null;
  if (count === null || !Number.isInteger(count) || !['dia', 'dias'].includes(plainAt(tokens, at + 1))) return null;

  const trails = plainAt(tokens, at + 2) === 'atras';
  // "faz 3 dias de serviço" says how long the work took, not when it was paid.
  if (!trails && (!opens || plainAt(tokens, at + 2) === 'de')) return null;
  return { length: at + (trails ? 3 : 2) - index, date: daysBefore(today, count) };
}

function dayNumber(token: Token | undefined): number | null {
  const value = token?.plain === 'primeiro' ? 1 : (token?.value ?? null);
  return value !== null && Number.isInteger(value) && value >= 1 && value <= 31 ? value : null;
}

/** The month in "5 de novembro" or "dia 15 do 11", counted from zero. */
function monthAfter(tokens: Token[], index: number, saysDay: boolean): number | null {
  const link = plainAt(tokens, index + 1);
  if (link !== 'de' && link !== 'do') return null;

  const named = MONTHS.indexOf(plainAt(tokens, index + 2));
  if (named >= 0) return named;

  const numbered = tokens[index + 2]?.value ?? 0;
  const isMonthNumber = saysDay && link === 'do' && numbered >= 1 && numbered <= 12;
  return isMonthNumber && !MONEY_AFTER.has(plainAt(tokens, index + 3)) ? numbered - 1 : null;
}

/** "dia 5", "primeiro de dezembro", "dia 5 do mês passado" or "05/11". */
function dateAt(tokens: Token[], index: number, today: Date): Phrase | null {
  const saysDay = plainAt(tokens, index) === 'dia';
  // "por dia 30 reais" is a daily rate.
  if (saysDay && ['por', 'cada', 'ao'].includes(plainAt(tokens, index - 1))) return null;
  const at = saysDay ? index + 1 : index;
  const phrase = (wordsAfter: number, date: Date | null): Phrase => ({ length: at + 1 + wordsAfter - index, date });

  const [, slashDay, slashMonth = ''] = SLASH_DATE.exec(tokens[at]?.text ?? '') ?? [];
  const month = Number(slashMonth);
  // "1/2 saco" is half a bag, not the first of February.
  if (slashDay && month >= 1 && month <= 12 && (saysDay || slashMonth.length === 2)) {
    return phrase(0, latestInMonth(Number(slashDay), month - 1, today));
  }

  const day = dayNumber(tokens[at]);
  const next = plainAt(tokens, at + 1);
  if (day === null || MONEY_AFTER.has(next) || next === 'centavos') return null;

  const namedMonth = monthAfter(tokens, at, saysDay);
  if (namedMonth !== null) return phrase(2, latestInMonth(day, namedMonth, today));
  if (!saysDay) return null;

  if (wordsAt(tokens, at + 1, ['do', 'mes', 'passado'])) {
    return phrase(3, calendarDate(today.getFullYear(), today.getMonth() - 1, day));
  }
  return phrase(0, latestDayOfAnyMonth(day, today));
}

/** The latest such weekday before today. */
function weekdayAt(tokens: Token[], index: number, today: Date): Phrase | null {
  const weekday = WEEKDAYS.indexOf(plainAt(tokens, index));
  if (weekday < 0) return null;

  let length = plainAt(tokens, index + 1) === 'feira' ? 2 : 1;
  if (['passada', 'passado'].includes(plainAt(tokens, index + length))) length += 1;
  const isLastWeek = wordsAt(tokens, index + length, ['da', 'semana', 'passada']);
  if (isLastWeek) length += 3;

  const isWeekend = weekday === 0 || weekday === 6;
  const readsAsOrdinal =
    WORDS_BEFORE_ORDINAL.has(plainAt(tokens, index - 1)) || WORDS_AFTER_ORDINAL.has(plainAt(tokens, index + 1));
  if (length === 1 && !isWeekend && readsAsOrdinal) return null;

  // Weeks start on Monday. Said on a Thursday, "quinta" is last week's: today would be "hoje".
  const daysAgo = isLastWeek
    ? ((today.getDay() + 6) % 7) + 7 - ((weekday + 6) % 7)
    : (today.getDay() - weekday + 7) % 7 || 7;
  return { length, date: daysBefore(today, daysAgo) };
}

/**
 * Takes the day out of what was said, so its numbers are never read as money or
 * quantity. `day` is the first one said, as YYYY-MM-DD, or null.
 */
export function takeSpokenDay(tokens: Token[], now: number): { day: string | null; rest: Token[] } {
  const current = new Date(now);
  const today = new Date(current.getFullYear(), current.getMonth(), current.getDate(), 12);
  const rest: Token[] = [];
  let firstDate: Date | null = null;

  let skipUntil = 0;
  for (const [index, token] of tokens.entries()) {
    if (index < skipUntil) continue;
    const phrase =
      relativeDayAt(tokens, index, today) ??
      daysAgoAt(tokens, index, today) ??
      dateAt(tokens, index, today) ??
      weekdayAt(tokens, index, today);

    if (!phrase) {
      rest.push(token);
      continue;
    }
    while (LEAD_WORDS.has(rest.at(-1)?.plain ?? '')) rest.pop();
    firstDate ??= phrase.date;
    skipUntil = index + phrase.length;
  }

  return { day: firstDate ? toDayKey(firstDate.getTime()) : null, rest };
}
