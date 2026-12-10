// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tally } from './tally';

const strokesPerSquare = (count: number): number[] =>
  [...render(<Tally count={count} />).container.querySelectorAll('svg')].map(
    (square) => square.querySelectorAll('path').length,
  );

describe('tally', () => {
  afterEach(cleanup);

  it('closes a square every five and leaves the rest open', () => {
    expect(strokesPerSquare(12)).toEqual([5, 5, 2]);
  });

  it('draws nothing for zero', () => {
    expect(strokesPerSquare(0)).toEqual([]);
  });
});
