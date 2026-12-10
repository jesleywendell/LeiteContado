import { formatNumber } from './format';
import { tokenize } from './numbers';
import type { CowRecord } from './types';

export type SpokenCow = Pick<CowRecord, 'cowName' | 'litres' | 'rationKg'>;

const NOT_NAMES = new Set(
  'a o as os de da do deu com e comeu come produziu foi hoje vaca vaquinha leite racao litro litros l quilo quilos kg meio'.split(
    ' ',
  ),
);
const KILO_WORDS = new Set(['kg', 'quilo', 'quilos']);

/** The lowest cow is worth mentioning below this share of the others' average. */
export const LOW_PRODUCTION_RATIO = 0.7;
/** Eating at least this share of the others' ration counts as "the same ration". */
const SAME_RATION_RATIO = 0.9;
export const MIN_COWS_FOR_TIP = 3;

const capitalize = (word: string): string => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

/** Understands "Mimosa, 3 litros", with optional ration and several cows in a row. */
export function parseCows(sentence: string): SpokenCow[] {
  const tokens = tokenize(sentence);
  const cows: SpokenCow[] = [];
  let nameWords: string[] = [];

  tokens.forEach((token, index) => {
    if (token.value === null) {
      if (!NOT_NAMES.has(token.plain)) nameWords.push(capitalize(token.text));
      return;
    }

    const next = tokens[index + 1]?.plain ?? '';
    const previousCow = cows.at(-1);
    if (KILO_WORDS.has(next)) {
      if (previousCow) previousCow.rationKg = token.value;
    } else if (nameWords.length > 0) {
      const hasHalf = tokens[index + 2]?.plain === 'e' && tokens[index + 3]?.plain === 'meio';
      cows.push({ cowName: nameWords.join(' '), litres: token.value + (hasHalf ? 0.5 : 0), rationKg: null });
      nameWords = [];
    }
  });

  return cows;
}

const average = (values: number[]): number => values.reduce((total, value) => total + value, 0) / values.length;

/** One sentence about the cow that gives much less than the rest, if there is one. */
export function cowTip(cows: readonly SpokenCow[]): string | null {
  if (cows.length < MIN_COWS_FOR_TIP) return null;

  const [lowest, ...others] = [...cows].sort((a, b) => a.litres - b.litres);
  if (!lowest || lowest.litres >= average(others.map((cow) => cow.litres)) * LOW_PRODUCTION_RATIO) return null;

  const subject = `A ${lowest.cowName} deu ${formatNumber(lowest.litres)} L`;
  const otherRations = others.flatMap((cow) => (cow.rationKg === null ? [] : [cow.rationKg]));

  if (lowest.rationKg === null || otherRations.length === 0) {
    return `${subject}, bem menos que as outras; converse com o técnico.`;
  }
  return lowest.rationKg >= average(otherRations) * SAME_RATION_RATIO
    ? `${subject} e come a mesma ração das outras; converse com o técnico.`
    : `${subject} e come menos ração que as outras; converse com o técnico.`;
}
