import { describe, expect, it } from 'vitest';
import { fortnightDays, fortnightLabel, fortnightOf, previousFortnight } from './fortnight';

describe('fortnight', () => {
  it('splits the month between day 15 and day 16', () => {
    expect(fortnightOf(new Date(2026, 11, 15, 23, 59).getTime())).toBe('2026-12-1');
    expect(fortnightOf(new Date(2026, 11, 16, 0, 0).getTime())).toBe('2026-12-2');
  });

  it('goes back across months and years', () => {
    expect(previousFortnight('2026-12-1')).toBe('2026-11-2');
    expect(previousFortnight('2027-01-1')).toBe('2026-12-2');
  });

  it('counts the days of short and long second halves', () => {
    expect(fortnightDays('2026-02-2')).toBe(13);
    expect(fortnightDays('2026-12-2')).toBe(16);
  });

  it('writes the period in Portuguese', () => {
    expect(fortnightLabel('2026-11-2')).toBe('16 a 30 de novembro de 2026');
  });
});
