import { describe, expect, it } from 'vitest';
import { parseRoute, toHash, type Route } from './navigation';

describe('parseRoute', () => {
  it.each(['', '#', '#/', '#/qualquer-coisa'])('opens the home on "%s"', (hash) => {
    expect(parseRoute(hash)).toEqual({ page: 'inicio' });
  });

  it('opens the community page', () => {
    expect(parseRoute('#/comunidade')).toEqual({ page: 'comunidade' });
  });

  it('opens the page to record an expense, empty', () => {
    expect(parseRoute('#/anotar')).toEqual({ page: 'anotar', phrase: null });
  });

  it('reads the phrase a gadget or a shortcut sent', () => {
    expect(parseRoute('#/anotar?frase=comprei%20ra%C3%A7%C3%A3o%20por%20180%20reais')).toEqual({
      page: 'anotar',
      phrase: 'comprei ração por 180 reais',
    });
  });

  it('keeps a question mark that was not encoded', () => {
    expect(parseRoute('#/anotar?frase=quanto%20sobrou?')).toEqual({ page: 'anotar', phrase: 'quanto sobrou?' });
  });

  it('ignores an empty phrase and other parameters', () => {
    expect(parseRoute('#/anotar?frase=%20%20&outra=1')).toEqual({ page: 'anotar', phrase: null });
  });

  it('cuts a phrase that is too long to be a sentence', () => {
    const route = parseRoute(`#/anotar?frase=${'a'.repeat(5000)}`);

    expect(route).toEqual({ page: 'anotar', phrase: 'a'.repeat(300) });
  });
});

describe('toHash', () => {
  it.each<Route>([
    { page: 'inicio' },
    { page: 'comunidade' },
    { page: 'anotar', phrase: null },
    { page: 'anotar', phrase: 'comprei ração & sal por 180 reais?' },
  ])('writes an address that reads back as the same page: %o', (route) => {
    expect(parseRoute(toHash(route))).toEqual(route);
  });
});
