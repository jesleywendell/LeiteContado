import { describe, expect, it } from 'vitest';
import { formatDay, formatMoment, toDayKey } from './format';

const MOMENT = new Date(2026, 10, 20, 10, 5).getTime();

describe('format', () => {
  it('writes the day as the producer reads it', () => {
    expect(formatDay(MOMENT)).toBe('20/11');
  });

  it('writes the moment of a sync with the day and the time', () => {
    expect(formatMoment(MOMENT)).toBe('20/11 às 10:05');
  });

  it('writes the local calendar day, not the one in Greenwich', () => {
    expect(toDayKey(new Date(2026, 10, 20, 23, 30).getTime())).toBe('2026-11-20');
  });
});
