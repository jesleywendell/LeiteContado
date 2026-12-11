/** A word of a spoken sentence. Number words ("cento e vinte") are joined into one token. */
export type Token = {
  text: string;
  /** Lowercase and without accents, for matching. */
  plain: string;
  value: number | null;
};

const NUMBER_WORDS = new Map<string, number>(
  Object.entries({
    um: 1,
    uma: 1,
    dois: 2,
    duas: 2,
    tres: 3,
    quatro: 4,
    cinco: 5,
    seis: 6,
    sete: 7,
    oito: 8,
    nove: 9,
    dez: 10,
    onze: 11,
    doze: 12,
    treze: 13,
    quatorze: 14,
    catorze: 14,
    quinze: 15,
    dezesseis: 16,
    dezessete: 17,
    dezoito: 18,
    dezenove: 19,
    vinte: 20,
    trinta: 30,
    quarenta: 40,
    cinquenta: 50,
    sessenta: 60,
    setenta: 70,
    oitenta: 80,
    noventa: 90,
    cem: 100,
    cento: 100,
    duzentos: 200,
    duzentas: 200,
    trezentos: 300,
    trezentas: 300,
    quatrocentos: 400,
    quatrocentas: 400,
    quinhentos: 500,
    quinhentas: 500,
    seiscentos: 600,
    seiscentas: 600,
    setecentos: 700,
    setecentas: 700,
    oitocentos: 800,
    oitocentas: 800,
    novecentos: 900,
    novecentas: 900,
  }),
);

/** Words that make the number before them money. */
export const MONEY_AFTER: ReadonlySet<string> = new Set(['reais', 'real', 'conto', 'contos', 'pila', 'pilas']);

const THOUSAND = 'mil';
const HALVES = new Set(['meio', 'meia']);
const DIGITS = /^\d/;
const BRAZILIAN_THOUSANDS = /^\d{1,3}(\.\d{3})+(,\d+)?$/;

export function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function toPlain(text: string): string {
  return stripAccents(text.toLowerCase());
}

/** Reads "42", "42,5" or "1.200,50". Returns null for anything else. */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const normalized = BRAZILIAN_THOUSANDS.test(trimmed) ? trimmed.replaceAll('.', '') : trimmed;
  const value = Number(normalized.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/** The text a decimal field shows, with a Brazilian comma. */
export function toDecimalText(value: number | null): string {
  return value === null ? '' : String(Math.round(value * 100) / 100).replace('.', ',');
}

function digitValue(word: string): number | null {
  return DIGITS.test(word) ? parseDecimal(word) : null;
}

/** "cento e vinte" and "vinte e cinco" are one number; "dois e três" are two. */
function canAdd(current: number, next: number): boolean {
  if (current === 0) return next < 1000;
  const tail = current % 100;
  if (tail === 0) return current >= 100 && next < 100;
  return tail >= 20 && tail % 10 === 0 && next < 10;
}

function readNumber(words: string[], start: number): { value: number; end: number } | null {
  const first = words[start] ?? '';
  const firstValue = NUMBER_WORDS.get(first) ?? digitValue(first);
  if (firstValue === null && first !== THOUSAND) return null;

  let thousands = first === THOUSAND ? 1000 : 0;
  let current = firstValue ?? 0;
  let index = start + 1;

  while (index < words.length) {
    const word = words[index] ?? '';
    const following = words[index + 1] ?? '';
    const juxtaposed = NUMBER_WORDS.get(word);

    if (word === THOUSAND && thousands === 0) {
      thousands = current * 1000;
      current = 0;
      index += 1;
    } else if (thousands > 0 && current === 0 && juxtaposed !== undefined) {
      current = juxtaposed;
      index += 1;
    } else if (word === 'e') {
      const next = NUMBER_WORDS.get(following) ?? (current === 0 ? digitValue(following) : null);
      if (next !== null && canAdd(current, next)) current += next;
      else if (HALVES.has(following)) current += 0.5;
      else break;
      index += 2;
    } else {
      break;
    }
  }

  return { value: thousands + current, end: index };
}

export function tokenize(sentence: string): Token[] {
  const originals = sentence.toLowerCase().match(/r\$|\d{1,2}\/\d{1,2}|\d+(?:[.,]\d+)*|\p{L}+/gu) ?? [];
  const words = originals.map(stripAccents);
  const tokens: Token[] = [];

  let index = 0;
  while (index < words.length) {
    const number = readNumber(words, index);
    const end = number?.end ?? index + 1;
    tokens.push({
      text: originals.slice(index, end).join(' '),
      plain: words.slice(index, end).join(' '),
      value: number?.value ?? null,
    });
    index = end;
  }
  return tokens;
}
