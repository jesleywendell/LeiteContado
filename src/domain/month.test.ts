import { describe, expect, it } from 'vitest';
import { MONTH_ID_PATTERN, monthLabel, monthOf, recentMonths, shiftMonth } from './month';

describe('months', () => {
  it('names the month of a moment in local time', () => {
    expect(monthOf(new Date(2026, 10, 30, 23, 59).getTime())).toBe('2026-11');
    expect(monthOf(new Date(2026, 11, 1, 0, 0).getTime())).toBe('2026-12');
  });

  it('moves across years in both directions', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-11', 3)).toBe('2027-02');
    expect(shiftMonth('2026-05', 0)).toBe('2026-05');
  });

  it('lists the latest months, oldest first, ending in the current one', () => {
    expect(recentMonths(new Date(2026, 11, 12).getTime(), 3)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(recentMonths(new Date(2026, 1, 3).getTime(), 3)).toEqual(['2025-12', '2026-01', '2026-02']);
  });

  it('writes the month in words', () => {
    expect(monthLabel('2026-03')).toBe('março de 2026');
    expect(monthLabel('2026-12')).toBe('dezembro de 2026');
  });

  it.each(['2026-13', '2026-00', '26-01', '2026-1', '2026-01-01', 'janeiro'])('does not take "%s" for a month', (text) => {
    expect(MONTH_ID_PATTERN.test(text)).toBe(false);
  });
});
