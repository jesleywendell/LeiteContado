import { useLiveQuery } from 'dexie-react-hooks';
import { db, SETTINGS_ID } from '../../data/db';
import type { Closure, CowRecord, Delivery, Expense, Goal, Producer, Settings } from '../../domain/types';

export type AppData = {
  producers: Producer[];
  deliveries: Delivery[];
  expenses: Expense[];
  cowRecords: CowRecord[];
  closures: Closure[];
  goals: Goal[];
  settings: Settings;
};

/**
 * Reads the whole tank, which is small, and updates on every write.
 * Returns undefined while the first read (or the first seed) is running.
 */
export function useAppData(): AppData | undefined {
  return useLiveQuery(async () => {
    const [producers, deliveries, expenses, cowRecords, closures, goals, settings] = await Promise.all([
      db.producers.toArray(),
      db.deliveries.toArray(),
      db.expenses.toArray(),
      db.cowRecords.toArray(),
      db.closures.toArray(),
      db.goals.toArray(),
      db.settings.get(SETTINGS_ID),
    ]);
    return settings && { producers, deliveries, expenses, cowRecords, closures, goals, settings };
  });
}
