import { useSyncExternalStore } from 'react';

export type Route =
  | { page: 'inicio' }
  /** `phrase` may come from a gadget or a shortcut. It only fills the screen: nothing is saved before the producer confirms. */
  | { page: 'anotar'; phrase: string | null }
  | { page: 'comunidade' };

const MAX_PHRASE_LENGTH = 300;

export function parseRoute(hash: string): Route {
  const address = hash.replace(/^#\/?/, '');
  const queryStart = address.indexOf('?');
  const path = queryStart === -1 ? address : address.slice(0, queryStart);
  const query = queryStart === -1 ? '' : address.slice(queryStart + 1);

  if (path === 'comunidade') return { page: 'comunidade' };
  if (path !== 'anotar') return { page: 'inicio' };

  const phrase = new URLSearchParams(query).get('frase')?.trim().slice(0, MAX_PHRASE_LENGTH);
  return { page: 'anotar', phrase: phrase ? phrase : null };
}

export function toHash(route: Route): string {
  switch (route.page) {
    case 'inicio':
      return '#/';
    case 'comunidade':
      return '#/comunidade';
    case 'anotar':
      return route.phrase ? `#/anotar?frase=${encodeURIComponent(route.phrase)}` : '#/anotar';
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
