import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { RelayedPhrase } from '../protocol/message.ts';
import { eventsUrl, newChannelId, subscribeToPhrases, type RelayStatus } from './relay-client.ts';

const NOW = Date.parse('2026-12-11T10:00:00Z');

class FakeEventSource {
  onopen: ((event: Event) => unknown) | null = null;
  onerror: ((event: Event) => unknown) | null = null;
  readyState = 0;
  closed = false;
  private listener: ((event: MessageEvent<string>) => void) | undefined;
  readonly url: string;
  constructor(url: string) {
    this.url = url;
  }
  addEventListener(_type: 'phrase', listener: (event: MessageEvent<string>) => void) {
    this.listener = listener;
  }
  close() {
    this.closed = true;
  }
  emit(data: unknown) {
    this.listener?.({ data: typeof data === 'string' ? data : JSON.stringify(data) } as MessageEvent<string>);
  }
}

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

function relayed(overrides: Partial<RelayedPhrase> = {}): RelayedPhrase {
  return {
    version: 1,
    id: crypto.randomUUID(),
    text: 'comprei 5 sacos de ração por 600 reais',
    target: 'produtor',
    spokenAt: new Date(NOW - 5_000).toISOString(),
    recognizer: 'speech-on-device',
    sequence: 1,
    receivedAt: new Date(NOW - 4_000).toISOString(),
    ...overrides,
  };
}

function subscribe(options: { target?: 'operador' | 'produtor' | 'vacas'; storage?: MemoryStorage } = {}) {
  let source: FakeEventSource | undefined;
  const phrases: string[] = [];
  const statuses: RelayStatus[] = [];
  const stop = subscribeToPhrases({
    relayUrl: 'https://relay.example/',
    channel: 'canal-de-teste-0001',
    target: options.target,
    storage: options.storage ?? new MemoryStorage(),
    now: () => NOW,
    onPhrase: (phrase) => phrases.push(phrase.text),
    onStatus: (status) => statuses.push(status),
    createEventSource: (url) => (source = new FakeEventSource(url)),
  });
  return { source: source!, phrases, statuses, stop };
}

describe('relay client', () => {
  test('builds the events address without a double slash', () => {
    assert.equal(
      eventsUrl({ relayUrl: 'https://relay.example/', channel: 'abc' }),
      'https://relay.example/v1/channels/abc/events',
    );
  });

  test('hands a phrase to the app once, even when the relay replays it', () => {
    const { source, phrases } = subscribe();
    const phrase = relayed();
    source.emit(phrase);
    source.emit(phrase);
    assert.deepEqual(phrases, ['comprei 5 sacos de ração por 600 reais']);
  });

  test('remembers what it handed over after the page reloads', () => {
    const storage = new MemoryStorage();
    const phrase = relayed();
    subscribe({ storage }).source.emit(phrase);
    const again = subscribe({ storage });
    again.source.emit(phrase);
    assert.deepEqual(again.phrases, []);
  });

  test('leaves a phrase for another screen to that screen', () => {
    const storage = new MemoryStorage();
    const forOperator = relayed({ target: 'operador', text: 'José entregou 42 litros' });
    const producerScreen = subscribe({ target: 'produtor', storage });
    producerScreen.source.emit(forOperator);
    producerScreen.source.emit(relayed({ target: null, text: 'quanto sobrou?' }));
    assert.deepEqual(producerScreen.phrases, ['quanto sobrou?']);

    const operatorScreen = subscribe({ target: 'operador', storage });
    operatorScreen.source.emit(forOperator);
    assert.deepEqual(operatorScreen.phrases, ['José entregou 42 litros']);
  });

  test('drops old commands and anything that is not a phrase', () => {
    const { source, phrases } = subscribe();
    source.emit(relayed({ spokenAt: new Date(NOW - 60 * 60_000).toISOString() }));
    source.emit('{not json');
    source.emit({ hello: 'world' });
    assert.deepEqual(phrases, []);
  });

  test('reports the connection and closes it when stopped', () => {
    const { source, statuses, stop } = subscribe();
    source.onopen?.(new Event('open'));
    source.readyState = 2;
    source.onerror?.(new Event('error'));
    stop();
    assert.deepEqual(statuses, ['connecting', 'listening', 'offline', 'offline']);
    assert.equal(source.closed, true);
  });

  test('makes channel ids the relay accepts', () => {
    const id = newChannelId();
    assert.match(id, /^[A-Za-z0-9_-]{16,64}$/);
    assert.notEqual(id, newChannelId());
  });
});
