import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { LeiteDatabase } from './db';
import { resetDemo, seedIfEmpty } from './seed';

const NOW = new Date(2026, 11, 10, 15, 0);

describe('seed', () => {
  const database = new LeiteDatabase('seed-test');
  afterEach(async () => {
    await database.delete({ disableAutoOpen: false });
  });

  it('writes the demo data only once', async () => {
    await seedIfEmpty(database, NOW);
    await seedIfEmpty(database, NOW);

    expect(await database.producers.count()).toBe(8);
    expect(await database.closures.count()).toBe(1);
  });

  it('brings the demo back to the start after a reset', async () => {
    await seedIfEmpty(database, NOW);
    const seededDeliveries = await database.deliveries.count();
    await database.deliveries.add({ producerId: 1, litres: 42, deliveredAt: NOW.getTime() });

    await resetDemo(database, NOW);

    expect(await database.deliveries.count()).toBe(seededDeliveries);
  });
});
