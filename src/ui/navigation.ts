import { useSyncExternalStore } from 'react';

export type Route =
  | { page: 'inicio' }
  | { page: 'operador' }
  | { page: 'produtores' }
  | { page: 'produtor'; producerId: number }
  | { page: 'boletim'; producerId: number }
  | { page: 'vacas'; producerId: number }
  | { page: 'painel' };

const PRODUCER_PAGES = { gastos: 'produtor', boletim: 'boletim', vacas: 'vacas' } as const;

export function parseRoute(hash: string): Route {
  const [first, second, third] = hash.replace(/^#\/?/, '').split('/');
  if (first === 'operador') return { page: 'operador' };
  if (first === 'painel') return { page: 'painel' };
  if (first !== 'produtor') return { page: 'inicio' };

  const producerId = Number(second);
  if (!Number.isInteger(producerId) || producerId <= 0) return { page: 'produtores' };
  const page = Object.entries(PRODUCER_PAGES).find(([segment]) => segment === third)?.[1];
  return { page: page ?? 'produtor', producerId };
}

export function toHash(route: Route): string {
  switch (route.page) {
    case 'inicio':
      return '#/';
    case 'operador':
      return '#/operador';
    case 'painel':
      return '#/painel';
    case 'produtores':
      return '#/produtor';
    case 'produtor':
      return `#/produtor/${route.producerId}`;
    case 'boletim':
      return `#/produtor/${route.producerId}/boletim`;
    case 'vacas':
      return `#/produtor/${route.producerId}/vacas`;
  }
}

export function navigate(route: Route): void {
  window.location.hash = toHash(route);
}

function subscribeToHash(onChange: () => void): () => void {
  // Hash navigation keeps the scroll position; a new screen must start at the top.
  const handleChange = () => {
    window.scrollTo(0, 0);
    onChange();
  };
  window.addEventListener('hashchange', handleChange);
  return () => {
    window.removeEventListener('hashchange', handleChange);
  };
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash);
  return parseRoute(hash);
}
