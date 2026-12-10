import { fortnightOf, type FortnightId } from '../domain/fortnight';
import { toPlain } from '../domain/numbers';
import {
  UserError,
  type CowRecord,
  type Delivery,
  type Expense,
  type Goal,
  type NewRecord,
  type Settings,
} from '../domain/types';
import { db, SETTINGS_ID } from './db';

export const MAX_LITRES_PER_DELIVERY = 200;
export const MAX_LITRES_PER_COW = 60;

async function ensureOpen(timestamp: number): Promise<void> {
  if (await db.closures.get(fortnightOf(timestamp))) {
    throw new UserError('Essa quinzena já foi fechada. Para anotar, reabra a quinzena na tela do operador.');
  }
}

export async function addDelivery(delivery: NewRecord<Delivery>): Promise<number> {
  if (!(delivery.litres > 0 && delivery.litres <= MAX_LITRES_PER_DELIVERY)) {
    throw new UserError(`Confira os litros. Precisa ser mais que zero e no máximo ${MAX_LITRES_PER_DELIVERY}.`);
  }
  return db.transaction('rw', db.deliveries, db.closures, async () => {
    await ensureOpen(delivery.deliveredAt);
    return db.deliveries.add(delivery);
  });
}

export async function removeDelivery(id: number): Promise<void> {
  await db.transaction('rw', db.deliveries, db.closures, async () => {
    const delivery = await db.deliveries.get(id);
    if (!delivery) return;
    await ensureOpen(delivery.deliveredAt);
    await db.deliveries.delete(id);
  });
}

export async function addExpense(expense: NewRecord<Expense>): Promise<number> {
  if (!(expense.amount > 0)) throw new UserError('Diga quanto custou. O valor precisa ser maior que zero.');
  if (!expense.item.trim()) throw new UserError('Escreva o que foi comprado.');
  return db.expenses.add(expense);
}

export async function removeExpense(id: number): Promise<void> {
  await db.expenses.delete(id);
}

/** One goal per producer: saving again replaces it. */
export async function saveGoal(goal: Goal): Promise<void> {
  if (!(goal.target > 0)) throw new UserError('Diga o valor da meta. Precisa ser maior que zero.');
  await db.goals.put(goal);
}

export async function removeGoal(producerId: number): Promise<void> {
  await db.goals.delete(producerId);
}

export async function closeFortnight(fortnightId: FortnightId, now = Date.now()): Promise<void> {
  await db.transaction('rw', db.closures, db.settings, async () => {
    const settings = await db.settings.get(SETTINGS_ID);
    if (!settings) return;
    await db.closures.put({ fortnightId, closedAt: now, pricePerLitre: settings.pricePerLitre });
  });
}

export async function reopenFortnight(fortnightId: FortnightId): Promise<void> {
  await db.closures.delete(fortnightId);
}

export async function updateSettings(
  changes: Pick<Settings, 'pricePerLitre' | 'greenMarginRatio' | 'yellowMarginRatio'>,
): Promise<void> {
  const { pricePerLitre, greenMarginRatio, yellowMarginRatio } = changes;
  if (!(pricePerLitre > 0)) throw new UserError('O preço do litro precisa ser maior que zero.');
  if (!(greenMarginRatio <= 1 && yellowMarginRatio >= -1 && greenMarginRatio >= yellowMarginRatio)) {
    throw new UserError('Confira o semáforo: o verde precisa ser maior que o amarelo, até 100%.');
  }
  await db.settings.update(SETTINGS_ID, changes);
}

/** Saying a cow's name again on the same day corrects her record. */
export async function saveCowRecords(records: NewRecord<CowRecord>[]): Promise<void> {
  if (records.some(({ litres }) => !(litres >= 0 && litres <= MAX_LITRES_PER_COW))) {
    throw new UserError(`Confira os litros. Cada vaca vai até ${MAX_LITRES_PER_COW} litros.`);
  }
  await db.transaction('rw', db.cowRecords, async () => {
    for (const record of records) {
      const existing = await db.cowRecords
        .where('producerId')
        .equals(record.producerId)
        .filter((stored) => stored.date === record.date && toPlain(stored.cowName) === toPlain(record.cowName))
        .first();

      if (!existing) await db.cowRecords.add(record);
      else await db.cowRecords.put({ ...record, id: existing.id, rationKg: record.rationKg ?? existing.rationKg });
    }
  });
}

export async function updateCowRation(id: number, rationKg: number | null): Promise<void> {
  if (rationKg !== null && !(rationKg >= 0)) throw new UserError('A ração não pode ser menor que zero.');
  await db.cowRecords.update(id, { rationKg });
}

export async function removeCowRecord(id: number): Promise<void> {
  await db.cowRecords.delete(id);
}
