import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

/**
 * Additive migrations only: each one is applied once, in order, and never edited
 * afterwards. A column is added, a table is added; nothing recorded is dropped.
 *
 * The server keeps no name, no phone and no item: a device is only a hash of its key,
 * and what it sent is the total of each category in each month.
 */
const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE communities (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE producers (
    id INTEGER PRIMARY KEY,
    community_id INTEGER NOT NULL REFERENCES communities(id),
    key_hash TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL,
    last_sync_at INTEGER NOT NULL
  );
  CREATE INDEX producers_community ON producers(community_id);
  CREATE TABLE monthly_totals (
    producer_id INTEGER NOT NULL REFERENCES producers(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    category TEXT NOT NULL,
    total_cents INTEGER NOT NULL CHECK (total_cents > 0),
    PRIMARY KEY (producer_id, month, category)
  );
  CREATE INDEX monthly_totals_month ON monthly_totals(month);
  `,
];

/** All or nothing. */
export function inTransaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function openDatabase(path: string): Db {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL)');

  const applied = new Set(
    db
      .prepare('SELECT version FROM schema_migrations')
      .all()
      .map((row) => Number(row['version'])),
  );
  MIGRATIONS.forEach((sql, index) => {
    const version = index + 1;
    if (applied.has(version)) return;
    inTransaction(db, () => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(version, Date.now());
    });
  });
  return db;
}
