import { describe, expect, it } from 'vitest';
import { compareWithCommunity } from './comparison';
import { replyToExpense, replyToMonth } from './replies';
import type { CommunityMonth } from './types';

const AVERAGE: CommunityMonth = {
  others: 7,
  average: { racao: 566.43, 'sal-mineral': 39.29, sanidade: 0, energia: 0, 'mao-de-obra': 128.57, outros: 0 },
};

/** The currency format puts a non-breaking space after "R$": the tests read it as a plain one. */
const plain = (sentences: readonly string[]): string[] => sentences.map((sentence) => sentence.replaceAll('\u00a0', ' '));

describe('reply to a month', () => {
  it('says how much was spent against the others, and where it differs most', () => {
    const comparison = compareWithCommunity({ racao: 810, 'sal-mineral': 80 }, AVERAGE);

    expect(plain(replyToMonth('2026-11', comparison)).join(' ')).toBe(
      'Em novembro de 2026 você gastou R$ 890,00. A média dos outros 7 produtores foi R$ 734,29. ' +
        'Você gastou R$ 155,71 a mais que a média. ' +
        'Sua maior diferença está em ração: R$ 243,57 a mais que a média. ' +
        'Vale perguntar aos vizinhos onde e como compram.',
    );
  });

  it('says so when the producer spent less', () => {
    const comparison = compareWithCommunity({ racao: 300 }, AVERAGE);

    expect(plain(replyToMonth('2026-11', comparison))).toContain('Você gastou R$ 434,29 a menos que a média.');
  });

  it('says so when close to the average, with no advice to give', () => {
    const comparison = compareWithCommunity({ racao: 566.43, 'sal-mineral': 39.29, 'mao-de-obra': 128.57 }, AVERAGE);
    const reply = plain(replyToMonth('2026-11', comparison));

    expect(reply).toContain('Você está perto da média da comunidade.');
    expect(reply).toHaveLength(2);
  });
});

describe('reply to an expense', () => {
  const expense = { item: 'Ração', amount: 600, category: 'racao' } as const;

  it('confirms it and shows the month of its category against the others', () => {
    expect(plain(replyToExpense(expense, 810, 566.43))).toEqual([
      'Anotei R$ 600,00 de ração.',
      'Neste mês, em ração, você já gastou R$ 810,00.',
      'A média dos outros produtores é R$ 566,43.',
    ]);
  });

  it('only confirms and totals when there is no average to compare with', () => {
    expect(plain(replyToExpense(expense, 600, null))).toEqual([
      'Anotei R$ 600,00 de ração.',
      'Neste mês, em ração, você já gastou R$ 600,00.',
    ]);
  });
});
