import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_COMMUNITY_CODE, demoCommunityMonths } from '../src/api/demo-community';
import { recentMonths } from '../src/domain/month';
import { createApp, type App } from './app';
import { addProducer, createCommunity, replaceMonthlyTotals } from './community';
import type { Config } from './config';

const NOW = new Date(2026, 11, 12, 10, 0).getTime();
const KEY = 'a'.repeat(43);
const OTHER_KEY = 'b'.repeat(43);

let running: App | null = null;

async function start(config: Partial<Config> = {}): Promise<{ app: App; url: string }> {
  const app = createApp({ config: { demoMode: false, ...config }, now: () => NOW, log: () => undefined });
  await new Promise<void>((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const address = app.server.address();
  if (typeof address !== 'object' || address === null) throw new Error('the server did not start');
  running = app;
  return { app, url: `http://127.0.0.1:${(address satisfies AddressInfo).port}` };
}

afterEach(async () => {
  await running?.close();
  running = null;
});

type Months = { month: string; totals: Record<string, number> }[];

function sync(url: string, body: unknown, key: string | null = KEY) {
  return fetch(`${url}/api/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify(body),
  });
}

const november = (totals: Record<string, number>): Months => [{ month: '2026-11', totals }];

/** Three neighbours who spent on ration and mineral salt in November. */
const defaultNeighbours: Record<string, number>[] = [{ racao: 100, 'sal-mineral': 30 }, { racao: 200 }, { racao: 300 }];

function seedNeighbours(app: App, communityCode: string, spent = defaultNeighbours): void {
  const community = createCommunity(app.db, 'Serra Verde (teste)', NOW, communityCode);
  spent.forEach((totals, index) => {
    const producerId = addProducer(app.db, community.id, `neighbour-${communityCode}-${index}-key-for-the-test`, NOW);
    replaceMonthlyTotals(app.db, producerId, november(totals));
  });
}

describe('sync', () => {
  it('answers that it is alive', async () => {
    const { url } = await start();

    const response = await fetch(`${url}/api/health`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it('gives back the average of the others, in every category', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');

    const response = await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 1000 }) });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      communityName: 'Serra Verde (teste)',
      syncedAt: NOW,
      months: {
        '2026-11': {
          others: 3,
          average: { racao: 200, 'sal-mineral': 10, sanidade: 0, energia: 0, 'mao-de-obra': 0, outros: 0 },
        },
      },
    });
  });

  it('accepts the code as people write it', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');

    const response = await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 1 }) });

    expect(response.status).toBe(200);
  });

  it('keeps an average of fewer than three producers to itself', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026', [{ racao: 100 }, { racao: 200 }]);

    const body = (await (await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 1000 }) })).json()) as {
      months: unknown;
    };

    expect(body.months).toEqual({});
  });

  it('counts a producer only in the months in which something was spent', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');
    const community = createCommunity(app.db, 'Outra', NOW, 'OUTRA2026');
    expect(community.id).toBeGreaterThan(0);

    const body = (await (
      await sync(url, {
        communityCode: 'SERRA2026',
        months: [...november({ racao: 1 }), { month: '2026-10', totals: {} }],
      })
    ).json()) as { months: Record<string, unknown> };

    expect(Object.keys(body.months)).toEqual(['2026-11']);
  });

  it('never counts the producer who is asking, nor another community', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');
    seedNeighbours(app, 'VALE2026', [{ racao: 9000 }, { racao: 9000 }, { racao: 9000 }]);

    const first = await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 5000 }) });
    const second = await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 5000 }) });

    for (const response of [first, second]) {
      const { months } = (await response.json()) as { months: Record<string, { others: number; average: { racao: number } }> };
      expect(months['2026-11']).toMatchObject({ others: 3, average: { racao: 200 } });
    }
  });

  it('shows a neighbour the totals of the others that were sent after it', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');
    await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 1000 }) }, KEY);

    const response = await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 100 }) }, OTHER_KEY);

    const { months } = (await response.json()) as { months: Record<string, { others: number; average: { racao: number } }> };
    expect(months['2026-11']).toMatchObject({ others: 4, average: { racao: 400 } });
  });

  it('changes nothing when the same months are sent again', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');
    const body = { communityCode: 'SERRA2026', months: november({ racao: 1000, energia: 80 }) };

    await sync(url, body);
    const rowsAfterFirst = app.db.prepare('SELECT COUNT(*) AS rows FROM monthly_totals').get();
    await sync(url, body);

    expect(app.db.prepare('SELECT COUNT(*) AS rows FROM monthly_totals').get()).toEqual(rowsAfterFirst);
    expect(app.db.prepare('SELECT COUNT(*) AS producers FROM producers').get()).toEqual({ producers: 4 });
  });

  it('replaces a month with what was sent last, and clears a month sent empty', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');
    const totalsOfSender = () =>
      app.db.prepare('SELECT category, total_cents FROM monthly_totals WHERE producer_id = 4 ORDER BY category').all();

    await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 1000, energia: 80 }) });
    expect(totalsOfSender()).toEqual([
      { category: 'energia', total_cents: 8000 },
      { category: 'racao', total_cents: 100000 },
    ]);

    await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 640.5 }) });
    expect(totalsOfSender()).toEqual([{ category: 'racao', total_cents: 64050 }]);

    await sync(url, { communityCode: 'SERRA2026', months: [{ month: '2026-11', totals: {} }] });
    expect(totalsOfSender()).toEqual([]);
  });

  it('leaves the old community when the phone joins another', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');
    seedNeighbours(app, 'VALE2026');
    await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 5000 }) });

    await sync(url, { communityCode: 'VALE2026', months: november({ racao: 1 }) });
    const others = await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 1 }) }, OTHER_KEY);

    const { months } = (await others.json()) as { months: Record<string, { others: number; average: { racao: number } }> };
    expect(months['2026-11']).toMatchObject({ others: 3, average: { racao: 200 } });
  });

  it('serves the same averages the app shows before any sync, in the fictitious community', async () => {
    const { url } = await start({ demoMode: true });

    const response = await sync(url, {
      communityCode: DEMO_COMMUNITY_CODE,
      months: recentMonths(NOW, 3).map((month) => ({ month, totals: {} })),
    });

    expect(response.status).toBe(200);
    expect(((await response.json()) as { months: unknown }).months).toEqual(demoCommunityMonths(NOW));
  });

  it('does not store a name, an item or a day', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');

    await sync(url, { communityCode: 'SERRA2026', months: november({ racao: 1000 }), name: 'José', item: 'Farelo' });

    const columns = app.db.prepare("SELECT group_concat(name) AS names FROM pragma_table_info('producers')").get();
    expect(columns).toEqual({ names: 'id,community_id,key_hash,created_at,last_sync_at' });
    expect(JSON.stringify(app.db.prepare('SELECT * FROM producers WHERE id = 4').get())).not.toContain(KEY);
  });
});

describe('refusals', () => {
  it('asks who is calling when there is no device key', async () => {
    const { url } = await start();

    const response = await sync(url, { communityCode: 'SERRA2026', months: [] }, null);

    expect(response.status).toBe(401);
  });

  it('refuses a device key that is too short to be a secret', async () => {
    const { url } = await start();

    const response = await sync(url, { communityCode: 'SERRA2026', months: [] }, 'abc');

    expect(response.status).toBe(401);
  });

  it('says in plain words that the community was not found', async () => {
    const { url } = await start();

    const response = await sync(url, { communityCode: 'NAOEXISTE', months: [] });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: 'unknown_community', message: 'Não encontrei essa comunidade. Confira o código.' },
    });
  });

  it('stops answering after ten wrong codes, even to the right one', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');

    for (let attempt = 0; attempt < 10; attempt += 1) {
      expect((await sync(url, { communityCode: `ERRADO${attempt}XX`, months: [] })).status).toBe(404);
    }
    const blocked = await sync(url, { communityCode: 'SERRA2026', months: [] });

    expect(blocked.status).toBe(429);
  });

  it.each([
    ['an unknown category', { communityCode: 'SERRA2026', months: [{ month: '2026-11', totals: { cerveja: 10 } }] }],
    ['a month that does not exist', { communityCode: 'SERRA2026', months: [{ month: '2026-13', totals: {} }] }],
    ['a negative total', { communityCode: 'SERRA2026', months: [{ month: '2026-11', totals: { racao: -5 } }] }],
    ['a code too short', { communityCode: 'AB', months: [] }],
    ['the same month twice', { communityCode: 'SERRA2026', months: [...november({}), ...november({})] }],
    ['no body at all', null],
  ])('refuses %s with a message the producer can read', async (_name, body) => {
    const { url } = await start();

    const response = await sync(url, body);
    const { error } = (await response.json()) as { error: { message: string } };

    expect(response.status).toBe(400);
    expect(error.message).toMatch(/^[A-ZÀ-Ú]/);
    expect(error.message).not.toMatch(/invalid|expected|required/i);
  });

  it('refuses a body that is not JSON', async () => {
    const { url } = await start();

    const response = await fetch(`${url}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain', Authorization: `Bearer ${KEY}` },
      body: 'oi',
    });

    expect(response.status).toBe(415);
  });

  it('refuses a body that is too large', async () => {
    const { url } = await start();

    const response = await sync(url, { communityCode: 'SERRA2026', months: [], filler: 'x'.repeat(20_000) });

    expect(response.status).toBe(413);
  });

  it('tells the producer to check the phone date when the months are far from now', async () => {
    const { app, url } = await start();
    seedNeighbours(app, 'SERRA2026');

    const response = await sync(url, { communityCode: 'SERRA2026', months: [{ month: '2031-01', totals: {} }] });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: 'wrong_clock', message: 'Confira a data e a hora do celular.' },
    });
  });

  it('answers an unknown address with not found', async () => {
    const { url } = await start();

    expect((await fetch(`${url}/api/outra-coisa`)).status).toBe(404);
  });

  it('sends every answer with the security headers', async () => {
    const { url } = await start();

    const response = await fetch(`${url}/api/health`);

    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-request-id')).toBeTruthy();
  });
});
