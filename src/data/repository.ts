import { COMMUNITY_CODE_PATTERN, normalizeCommunityCode } from '../domain/community-code';
import { formatMoney } from '../domain/format';
import { monthOf, recentMonths } from '../domain/month';
import { SYNC_WINDOW_MONTHS } from '../domain/sync-payload';
import { UserError, type Expense, type NewRecord } from '../domain/types';
import { db, PROFILE_ID } from './db';
import { newDeviceKey } from './device-key';

export const MAX_EXPENSE_REAIS = 100_000;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 60;

const roundToCents = (reais: number): number => Math.round(reais * 100) / 100;

export async function addExpense(expense: NewRecord<Expense>, now = Date.now()): Promise<number> {
  const amount = roundToCents(expense.amount);
  if (!(amount > 0)) throw new UserError('Diga quanto custou. O valor precisa ser maior que zero.');
  if (amount > MAX_EXPENSE_REAIS) {
    throw new UserError(`Confira o valor. O máximo por gasto é ${formatMoney(MAX_EXPENSE_REAIS)}.`);
  }
  if (!expense.item.trim()) throw new UserError('Escreva o que foi comprado.');
  // Months outside the window are neither shown nor sent: an expense there would be lost from sight.
  if (!recentMonths(now, SYNC_WINDOW_MONTHS).includes(monthOf(expense.spentAt))) {
    throw new UserError(`Só dá para anotar gastos dos últimos ${SYNC_WINDOW_MONTHS} meses, até hoje.`);
  }
  return db.expenses.add({ ...expense, amount });
}

export async function removeExpense(id: number): Promise<void> {
  await db.expenses.delete(id);
}

function validCommunityCode(typed: string): string {
  const code = normalizeCommunityCode(typed);
  if (!COMMUNITY_CODE_PATTERN.test(code)) {
    throw new UserError('Confira o código da comunidade. Ele tem de 6 a 16 letras e números.');
  }
  return code;
}

/** Starts without a community: the code is typed later, where it can be checked at once. */
export async function createProfile(name: string): Promise<void> {
  const trimmed = name.trim();
  if (trimmed.length < MIN_NAME_LENGTH || trimmed.length > MAX_NAME_LENGTH) {
    throw new UserError('Escreva seu nome. Pode ser só o primeiro nome.');
  }
  await db.profile.put({ id: PROFILE_ID, name: trimmed, communityCode: null, deviceKey: newDeviceKey(), isDemo: false });
}

/** The averages kept on the phone belong to one community: another code starts from none. */
export async function joinCommunity(typedCode: string): Promise<void> {
  const code = validCommunityCode(typedCode);
  await db.transaction('rw', db.profile, db.syncState, async () => {
    const profile = await db.profile.get(PROFILE_ID);
    if (!profile || profile.communityCode === code) return;
    await db.profile.update(PROFILE_ID, { communityCode: code });
    await db.syncState.clear();
  });
}

export async function leaveCommunity(): Promise<void> {
  await db.transaction('rw', db.profile, db.syncState, async () => {
    await db.profile.update(PROFILE_ID, { communityCode: null });
    await db.syncState.clear();
  });
}

/** Everything the producer put on the phone. The log of errors stays: it holds no personal data. */
export async function eraseEverything(): Promise<void> {
  await db.transaction('rw', db.expenses, db.profile, db.syncState, async () => {
    await Promise.all([db.expenses.clear(), db.profile.clear(), db.syncState.clear()]);
  });
}
