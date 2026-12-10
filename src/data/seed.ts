import { db, SETTINGS_ID, type LeiteDatabase } from './db';
import { buildDemoData, DEMO_SETTINGS } from './demo-data';

async function writeDemoData(database: LeiteDatabase, now: Date): Promise<void> {
  const demo = buildDemoData(now);
  await database.producers.bulkAdd(demo.producers);
  await database.deliveries.bulkAdd(demo.deliveries);
  await database.expenses.bulkAdd(demo.expenses);
  await database.cowRecords.bulkAdd(demo.cowRecords);
  await database.closures.bulkAdd(demo.closures);
  await database.settings.add({ ...DEMO_SETTINGS, id: SETTINGS_ID });
}

export async function seedIfEmpty(database = db, now = new Date()): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    if (await database.settings.get(SETTINGS_ID)) return;
    await writeDemoData(database, now);
  });
}

/** Erases what was typed during a presentation and writes the demo data again. */
export async function resetDemo(database = db, now = new Date()): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    await Promise.all(database.tables.map((table) => table.clear()));
    await writeDemoData(database, now);
  });
}
