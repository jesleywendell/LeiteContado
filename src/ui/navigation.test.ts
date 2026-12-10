import { describe, expect, it } from 'vitest';
import { parseRoute, toHash, type Route } from './navigation';

describe('navigation', () => {
  const routes: Route[] = [
    { page: 'inicio' },
    { page: 'operador' },
    { page: 'painel' },
    { page: 'produtores' },
    { page: 'produtor', producerId: 1 },
    { page: 'boletim', producerId: 2 },
    { page: 'vacas', producerId: 3 },
  ];

  it.each(routes)('reads back the address it writes for $page', (route) => {
    expect(parseRoute(toHash(route))).toEqual(route);
  });

  it('sends unknown addresses to the home screen', () => {
    expect(parseRoute('#/qualquer')).toEqual({ page: 'inicio' });
  });

  it('asks for the producer again when the id is invalid', () => {
    expect(parseRoute('#/produtor/abc/boletim')).toEqual({ page: 'produtores' });
  });
});
