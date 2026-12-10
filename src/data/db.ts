import Dexie, { type EntityTable, type Table } from 'dexie';
import type { Closure, CowRecord, Delivery, Expense, Producer, Settings } from '../domain/types';

export const SETTINGS_ID = 'app';

export type StoredSettings = Settings & { id: typeof SETTINGS_ID };

export type ErrorLog = {
  id: number;
  message: string;
  stack: string | null;
  occurredAt: number;
};

export class LeiteDatabase extends Dexie {
  declare producers: EntityTable<Producer, 'id'>;
  declare deliveries: EntityTable<Delivery, 'id'>;
  declare expenses: EntityTable<Expense, 'id'>;
  declare cowRecords: EntityTable<CowRecord, 'id'>;
  declare closures: Table<Closure, string>;
  declare settings: Table<StoredSettings, string>;
  declare errorLogs: EntityTable<ErrorLog, 'id'>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      producers: '++id',
      deliveries: '++id, producerId, deliveredAt',
      expenses: '++id, producerId, spentAt',
      cowRecords: '++id, producerId, date',
      closures: 'fortnightId',
      settings: 'id',
      errorLogs: '++id',
    });
  }
}

export const db = new LeiteDatabase('leite-contado');
