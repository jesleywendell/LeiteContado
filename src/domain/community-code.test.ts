import { describe, expect, it } from 'vitest';
import { COMMUNITY_CODE_PATTERN, formatCommunityCode, normalizeCommunityCode } from './community-code';

describe('community code', () => {
  it.each([
    ['k7qm-4xt2', 'K7QM4XT2'],
    ['  carnauba ', 'CARNAUBA'],
    ['K7QM 4XT2', 'K7QM4XT2'],
  ])('reads "%s" as %s', (typed, expected) => {
    expect(normalizeCommunityCode(typed)).toBe(expected);
  });

  it('accepts six to sixteen letters and digits', () => {
    expect(COMMUNITY_CODE_PATTERN.test('K7QM4XT2')).toBe(true);
    expect(COMMUNITY_CODE_PATTERN.test('ABC12')).toBe(false);
    expect(COMMUNITY_CODE_PATTERN.test('A'.repeat(17))).toBe(false);
  });

  it('writes a code of eight in two groups', () => {
    expect(formatCommunityCode('K7QM4XT2')).toBe('K7QM-4XT2');
    expect(formatCommunityCode('CARNAUBA2026')).toBe('CARNAUBA2026');
  });
});
