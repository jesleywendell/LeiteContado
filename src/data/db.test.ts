import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { LeiteDatabase } from './db';

const NAME = 'upgrade-test';

describe('database upgrade', () => {
  afterEach(() => Dexie.delete(NAME));

  it('adds the goals table without touching what was recorded', async () => {
    const old = new Dexie(NAME);
    old.version(1).stores({ expenses: '++id, producerId, spentAt', closures: 'fortnightId' });
    await old.table('expenses').add({ producerId: 1, amount: 180 });
    old.close();

    const upgraded = new LeiteDatabase(NAME);
    await upgraded.goals.put({ producerId: 1, kind: 'sobra', target: 400 });

    expect(await upgraded.expenses.toArray()).toMatchObject([{ producerId: 1, amount: 180 }]);
    expect(await upgraded.goals.get(1)).toMatchObject({ target: 400 });
    upgraded.close();
  });
});
