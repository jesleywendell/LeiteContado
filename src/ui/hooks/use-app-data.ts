import { useLiveQuery } from 'dexie-react-hooks';
import { db, PROFILE_ID, SYNC_STATE_ID, type SyncState } from '../../data/db';
import type { Expense, Profile } from '../../domain/types';

export type AppData = {
  profile: Profile | null;
  expenses: Expense[];
  syncState: SyncState | null;
};

export type SignedInData = AppData & { profile: Profile };

export function isSignedIn(data: AppData): data is SignedInData {
  return data.profile !== null;
}

/**
 * Reads everything the phone holds, which is small, and updates on every write.
 * Returns undefined while the first read is running.
 */
export function useAppData(): AppData | undefined {
  return useLiveQuery(async () => {
    const [profile, expenses, syncState] = await Promise.all([
      db.profile.get(PROFILE_ID),
      db.expenses.toArray(),
      db.syncState.get(SYNC_STATE_ID),
    ]);
    return { profile: profile ?? null, expenses, syncState: syncState ?? null };
  });
}
