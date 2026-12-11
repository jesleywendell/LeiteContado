/**
 * Listens to the relay and hands each phrase from the watch to the web app once.
 *
 * The phrase is only text: the app runs it through the same parser and the same
 * confirmation screen as a phrase spoken or typed in the browser. Nothing is saved
 * from here.
 */
import { parseRelayedPhrase, type RelayedPhrase, type Target } from '../protocol/message.ts';

export type RelayStatus = 'connecting' | 'listening' | 'offline';

export type RelayConfig = {
  /** For example https://relay.example.com, without a trailing slash. */
  relayUrl: string;
  channel: string;
};

type EventSourceLike = {
  onopen: ((event: Event) => unknown) | null;
  onerror: ((event: Event) => unknown) | null;
  readonly readyState: number;
  addEventListener(type: 'phrase', listener: (event: MessageEvent<string>) => void): void;
  close(): void;
};

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export type SubscribeOptions = RelayConfig & {
  onPhrase: (phrase: RelayedPhrase) => void;
  onStatus?: (status: RelayStatus) => void;
  /** Ignore phrases meant for another screen. Phrases with no target always pass. */
  target?: Target;
  /** Phrases older than this are dropped: a command from yesterday would surprise. */
  maxAgeMs?: number;
  now?: () => number;
  createEventSource?: (url: string) => EventSourceLike;
  storage?: StorageLike;
};

const SEEN_KEY = 'leite-contado:relay-seen';
const SEEN_LIMIT = 200;
const CLOSED = 2;

/** Ids already handed to the app, kept across reloads because the relay replays what it holds. */
function seenIds(storage: StorageLike | undefined) {
  let ids: string[] = [];
  try {
    const stored: unknown = JSON.parse(storage?.getItem(SEEN_KEY) ?? '[]');
    if (Array.isArray(stored)) ids = stored.filter((id): id is string => typeof id === 'string');
  } catch {
    // A broken entry only means a phrase could be offered twice; the confirmation screen catches it.
  }
  const set = new Set(ids);
  return {
    has: (id: string) => set.has(id),
    add(id: string) {
      set.add(id);
      ids = [...ids, id].slice(-SEEN_LIMIT);
      try {
        storage?.setItem(SEEN_KEY, JSON.stringify(ids));
      } catch {
        // Storage full or blocked: the in-memory set still prevents repeats on this page.
      }
    },
  };
}

export function eventsUrl({ relayUrl, channel }: RelayConfig): string {
  return `${relayUrl.replace(/\/+$/, '')}/v1/channels/${encodeURIComponent(channel)}/events`;
}

/** Starts listening. Returns the function that stops. */
export function subscribeToPhrases(options: SubscribeOptions): () => void {
  const {
    onPhrase,
    onStatus,
    target,
    maxAgeMs = 15 * 60_000,
    now = Date.now,
    createEventSource = (url) => new EventSource(url),
    storage = typeof localStorage === 'undefined' ? undefined : localStorage,
  } = options;

  const seen = seenIds(storage);
  const source = createEventSource(eventsUrl(options));
  onStatus?.('connecting');

  source.onopen = () => onStatus?.('listening');
  // EventSource reconnects by itself unless the server refused it for good.
  source.onerror = () => onStatus?.(source.readyState === CLOSED ? 'offline' : 'connecting');

  source.addEventListener('phrase', (event) => {
    let data: unknown;
    try {
      data = JSON.parse(event.data);
    } catch {
      return;
    }
    const parsed = parseRelayedPhrase(data);
    if (!parsed.ok) return;
    const phrase = parsed.value;

    if (seen.has(phrase.id)) return;
    if (phrase.target !== null && target !== undefined && phrase.target !== target) return;
    seen.add(phrase.id);
    if (now() - Date.parse(phrase.spokenAt) > maxAgeMs) return;
    onPhrase(phrase);
  });

  return () => {
    source.close();
    onStatus?.('offline');
  };
}

/** A channel id for a new pairing: 128 random bits, URL-safe. */
export function newChannelId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
