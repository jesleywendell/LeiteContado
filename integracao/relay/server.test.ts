import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import type { RelayedPhrase } from '../protocol/message.ts';
import { createRelay } from './server.ts';

const CHANNEL = 'canal-de-teste-0001';
let clock = new Date('2026-12-11T10:00:00Z');
const relay = createRelay({ now: () => clock, heartbeatMs: 60_000, retentionMs: 60_000 });
let base = '';

before(async () => {
  await new Promise<void>((resolve) => relay.listen(0, resolve));
  base = `http://127.0.0.1:${(relay.address() as AddressInfo).port}`;
});
after(() => {
  relay.closeAllConnections();
  relay.close();
});

function phrase(overrides: Record<string, unknown> = {}) {
  return {
    version: 1,
    id: crypto.randomUUID(),
    text: 'José entregou 42 litros',
    target: 'operador',
    spokenAt: clock.toISOString(),
    recognizer: 'speech-on-device',
    ...overrides,
  };
}

function post(body: unknown, channel = CHANNEL) {
  return fetch(`${base}/v1/channels/${channel}/phrases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** Opens the event stream and collects phrases until `count` arrive. */
async function listen(count: number, headers: Record<string, string> = {}, channel = CHANNEL) {
  const controller = new AbortController();
  const response = await fetch(`${base}/v1/channels/${channel}/events`, { headers, signal: controller.signal });
  assert.equal(response.headers.get('content-type'), 'text/event-stream; charset=utf-8');
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  const phrases: RelayedPhrase[] = [];
  let buffer = '';

  async function next(): Promise<RelayedPhrase[]> {
    while (phrases.length < count) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let end;
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const data = block.split('\n').find((line) => line.startsWith('data: '));
        if (data) phrases.push(JSON.parse(data.slice(6)) as RelayedPhrase);
      }
    }
    controller.abort();
    return phrases;
  }
  return next;
}

describe('relay', () => {
  test('health check answers', async () => {
    const response = await fetch(`${base}/healthz`);
    assert.equal(response.status, 200);
  });

  test('delivers a phrase to a web app that is listening', async () => {
    const waiting = await listen(1, {}, 'canal-ao-vivo-00001');
    const sent = phrase();
    const response = await post(sent, 'canal-ao-vivo-00001');
    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), { accepted: true, duplicate: false, sequence: 1, listeners: 1 });

    const [received] = await waiting();
    assert.equal(received?.id, sent.id);
    assert.equal(received?.text, 'José entregou 42 litros');
    assert.equal(received?.sequence, 1);
  });

  test('keeps phrases for a web app that opens later, and a retry is not a second phrase', async () => {
    const channel = 'canal-depois-00001';
    const first = phrase({ text: 'comprei 5 sacos de ração por 600 reais', target: 'produtor' });
    await post(first, channel);
    const retry = await post(first, channel);
    assert.equal(retry.status, 200);
    assert.equal(((await retry.json()) as { duplicate: boolean }).duplicate, true);
    await post(phrase({ text: 'gastei 80 de combustível' }), channel);

    const received = await (await listen(2, {}, channel))();
    assert.deepEqual(
      received.map((item) => item.text),
      ['comprei 5 sacos de ração por 600 reais', 'gastei 80 de combustível'],
    );
  });

  test('a reconnecting web app gets only what it missed', async () => {
    const channel = 'canal-reconecta-01';
    await post(phrase({ text: 'um' }), channel);
    await post(phrase({ text: 'dois' }), channel);
    await post(phrase({ text: 'três' }), channel);

    const received = await (await listen(2, { 'Last-Event-ID': '1' }, channel))();
    assert.deepEqual(received.map((item) => item.text), ['dois', 'três']);
  });

  test('forgets phrases older than the retention time', async () => {
    const channel = 'canal-esquece-0001';
    await post(phrase({ text: 'velha' }), channel);
    clock = new Date(clock.getTime() + 120_000);
    await post(phrase({ text: 'nova', spokenAt: clock.toISOString() }), channel);

    const received = await (await listen(1, {}, channel))();
    assert.deepEqual(received.map((item) => item.text), ['nova']);
  });

  test('refuses what is not a valid phrase', async () => {
    assert.equal((await post(phrase({ text: '   ' }))).status, 422);
    assert.equal((await post(phrase({ id: 'not-a-uuid' }))).status, 422);
    assert.equal((await post(phrase({ target: 'cozinha' }))).status, 422);
    assert.equal((await post(phrase({ version: 2 }))).status, 422);
    assert.equal((await post(phrase({ text: 'x'.repeat(5_000) }))).status, 413);
    assert.equal((await post(phrase(), 'curto')).status, 400);

    const notJson = await fetch(`${base}/v1/channels/${CHANNEL}/phrases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{',
    });
    assert.equal(notJson.status, 400);
    const wrongType = await fetch(`${base}/v1/channels/${CHANNEL}/phrases`, { method: 'POST', body: 'oi' });
    assert.equal(wrongType.status, 415);
  });

  test('lets the browser listen from another origin', async () => {
    const preflight = await fetch(`${base}/v1/channels/${CHANNEL}/events`, { method: 'OPTIONS' });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), '*');
  });
});

describe('relay with a closed list of origins', () => {
  test('answers CORS only to the allowed origin', async () => {
    const strict = createRelay({ allowedOrigins: ['https://leite.example'] });
    await new Promise<void>((resolve) => strict.listen(0, resolve));
    const url = `http://127.0.0.1:${(strict.address() as AddressInfo).port}/healthz`;
    try {
      const allowed = await fetch(url, { headers: { Origin: 'https://leite.example' } });
      assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://leite.example');
      const other = await fetch(url, { headers: { Origin: 'https://outro.example' } });
      assert.equal(other.headers.get('access-control-allow-origin'), null);
    } finally {
      strict.close();
    }
  });
});
