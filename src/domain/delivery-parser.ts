import { toPlain, tokenize, type Token } from './numbers';
import type { Producer } from './types';

const LITRE_WORDS = new Set(['litro', 'litros', 'l']);

export type SpokenDelivery = {
  producerId: number | null;
  litres: number | null;
  /** More than one producer matches the name that was said. */
  isAmbiguous: boolean;
};

function matchProducers(sentence: string, producers: readonly Producer[]): Producer[] {
  const said = ` ${sentence} `;
  const containing = (nameOf: (producer: Producer) => string) =>
    producers.filter((producer) => said.includes(` ${nameOf(producer)} `));

  const byFullName = containing((producer) => toPlain(producer.name));
  if (byFullName.length > 0) return byFullName;

  const byTwoNames = containing((producer) => toPlain(producer.name).split(' ').slice(0, 2).join(' '));
  if (byTwoNames.length > 0) return byTwoNames;

  return containing((producer) => toPlain(producer.name).split(' ')[0] ?? '');
}

function findLitres(tokens: Token[]): number | null {
  const unitIndex = tokens.findIndex(
    (token, index) => token.value !== null && LITRE_WORDS.has(tokens[index + 1]?.plain ?? ''),
  );

  if (unitIndex >= 0) {
    const value = tokens[unitIndex]?.value ?? 0;
    const hasHalf = tokens[unitIndex + 2]?.plain === 'e' && tokens[unitIndex + 3]?.plain === 'meio';
    return hasHalf ? value + 0.5 : value;
  }

  const numbers = tokens.filter((token) => token.value !== null);
  return numbers.length === 1 ? (numbers[0]?.value ?? null) : null;
}

/** Understands sentences such as "José entregou 42 litros". */
export function parseDelivery(sentence: string, producers: readonly Producer[]): SpokenDelivery {
  const tokens = tokenize(sentence);
  const matches = matchProducers(tokens.map((token) => token.plain).join(' '), producers);

  return {
    producerId: matches.length === 1 ? (matches[0]?.id ?? null) : null,
    litres: findLitres(tokens),
    isAmbiguous: matches.length > 1,
  };
}
