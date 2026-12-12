import Dexie, { type EntityTable, type Table } from 'dexie';
import type { CommunityAverages, Expense, Profile } from '../domain/types';

export const PROFILE_ID = 'me';
export const SYNC_STATE_ID = 'last';

export type StoredProfile = Profile & { id: typeof PROFILE_ID };

/** What the last sync left on the phone: with it, the comparison works without internet. */
export type SyncState = {
  averages: CommunityAverages;
  /** Digest of the totals that were sent, to tell whether anything changed since. */
  sentDigest: string;
};

export type StoredSyncState = SyncState & { id: typeof SYNC_STATE_ID };

export type ErrorLog = {
  id: number;
  message: string;
  stack: string | null;
  occurredAt: number;
};

export class LeiteDatabase extends Dexie {
  declare expenses: EntityTable<Expense, 'id'>;
  declare profile: Table<StoredProfile, string>;
  declare syncState: Table<StoredSyncState, string>;
  declare errorLogs: EntityTable<ErrorLog, 'id'>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      expenses: '++id, spentAt',
      profile: 'id',
      syncState: 'id',
      errorLogs: '++id',
    });
  }
}

/** A new name on purpose: the database of the earlier prototype is left alone, not migrated. */
export const db = new LeiteDatabase('leite-contado-comunidade');
