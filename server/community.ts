import { createHash, randomInt } from 'node:crypto';
import { z } from 'zod';
import { categorySchema, MIN_OTHERS_FOR_AVERAGE, type SyncRequest } from '../src/api/contract';
import { normalizeCommunityCode } from '../src/domain/community-code';
import { monthOf, shiftMonth, type MonthId } from '../src/domain/month';
import { perCategory, type CommunityAverages, type CommunityMonth } from '../src/domain/types';
import { inTransaction, type Db } from './db';

/** A month this far ahead or behind the server's clock means the phone's date is wrong. */
const MONTHS_AHEAD_ALLOWED = 1;
const MONTHS_BEHIND_ALLOWED = 36;

/** No 0/O, 1/I/L: a code read aloud or copied from paper must not be ambiguous. */
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 8;

const communityRow = z.object({ id: z.number(), name: z.string() });
const producerRow = z.object({ id: z.number(), community_id: z.number() });
const countRow = z.object({ month: z.string(), others: z.number() });
const sumRow = z.object({ month: z.string(), category: categorySchema, sum_cents: z.number() });

export const hashDeviceKey = (deviceKey: string): string => createHash('sha256').update(deviceKey).digest('hex');

export function newCommunityCode(): string {
  return Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}

export function createCommunity(db: Db, name: string, now: number, code = newCommunityCode()): { id: number; code: string } {
  const normalized = normalizeCommunityCode(code);
  const { lastInsertRowid } = db
    .prepare('INSERT INTO communities (name, code, created_at) VALUES (?, ?, ?)')
    .run(name, normalized, now);
  return { id: Number(lastInsertRowid), code: normalized };
}

export function findCommunity(db: Db, code: string): z.infer<typeof communityRow> | null {
  const row = db.prepare('SELECT id, name FROM communities WHERE code = ?').get(normalizeCommunityCode(code));
  return row ? communityRow.parse(row) : null;
}

export function addProducer(db: Db, communityId: number, deviceKey: string, now: number): number {
  const { lastInsertRowid } = db
    .prepare('INSERT INTO producers (community_id, key_hash, created_at, last_sync_at) VALUES (?, ?, ?, ?)')
    .run(communityId, hashDeviceKey(deviceKey), now, now);
  return Number(lastInsertRowid);
}

export function replaceMonthlyTotals(db: Db, producerId: number, months: SyncRequest['months']): void {
  const remove = db.prepare('DELETE FROM monthly_totals WHERE producer_id = ? AND month = ?');
  const insert = db.prepare('INSERT INTO monthly_totals (producer_id, month, category, total_cents) VALUES (?, ?, ?, ?)');
  for (const { month, totals } of months) {
    remove.run(producerId, month);
    for (const [category, reais] of Object.entries(totals)) {
      const cents = Math.round(reais * 100);
      if (cents > 0) insert.run(producerId, month, category, cents);
    }
  }
}

/** What the other producers of the community spent, month by month, when there are enough of them. */
export function averagesOfOthers(db: Db, communityId: number, producerId: number, months: readonly MonthId[]): Record<MonthId, CommunityMonth> {
  const oldest = [...months].sort()[0];
  const newest = [...months].sort().at(-1);
  if (oldest === undefined || newest === undefined) return {};

  const range = [communityId, producerId, oldest, newest];
  const counts = z.array(countRow).parse(
    db
      .prepare(
        `SELECT t.month AS month, COUNT(DISTINCT t.producer_id) AS others
         FROM monthly_totals t JOIN producers p ON p.id = t.producer_id
         WHERE p.community_id = ? AND p.id <> ? AND t.month BETWEEN ? AND ?
         GROUP BY t.month`,
      )
      .all(...range),
  );
  const sums = z.array(sumRow).parse(
    db
      .prepare(
        `SELECT t.month AS month, t.category AS category, SUM(t.total_cents) AS sum_cents
         FROM monthly_totals t JOIN producers p ON p.id = t.producer_id
         WHERE p.community_id = ? AND p.id <> ? AND t.month BETWEEN ? AND ?
         GROUP BY t.month, t.category`,
      )
      .all(...range),
  );

  const wanted = new Set(months);
  return Object.fromEntries(
    counts
      .filter(({ month, others }) => wanted.has(month) && others >= MIN_OTHERS_FOR_AVERAGE)
      .map(({ month, others }) => {
        const average = perCategory((category) => {
          const cents = sums.find((row) => row.month === month && row.category === category)?.sum_cents ?? 0;
          return Math.round(cents / others) / 100;
        });
        return [month, { others, average }];
      }),
  );
}

export type SyncResult =
  | { ok: true; response: CommunityAverages }
  | { ok: false; reason: 'unknown-community' | 'wrong-clock' };

function isPlausible(month: MonthId, now: number): boolean {
  const current = monthOf(now);
  return month <= shiftMonth(current, MONTHS_AHEAD_ALLOWED) && month >= shiftMonth(current, -MONTHS_BEHIND_ALLOWED);
}

/**
 * Registers the device on first contact, replaces the months it sent and answers with what
 * the others spent. Sending the same months again changes nothing, so a sync may be retried.
 */
export function syncProducer(db: Db, input: { deviceKey: string; request: SyncRequest; now: number }): SyncResult {
  const { deviceKey, request, now } = input;
  if (!request.months.every(({ month }) => isPlausible(month, now))) return { ok: false, reason: 'wrong-clock' };

  return inTransaction(db, (): SyncResult => {
    const community = findCommunity(db, request.communityCode);
    if (!community) return { ok: false, reason: 'unknown-community' };

    const known = db.prepare('SELECT id, community_id FROM producers WHERE key_hash = ?').get(hashDeviceKey(deviceKey));
    const producer = known ? producerRow.parse(known) : null;
    const producerId = producer?.id ?? addProducer(db, community.id, deviceKey, now);

    if (producer && producer.community_id !== community.id) {
      // A phone that joins another community leaves nothing behind in the first.
      db.prepare('DELETE FROM monthly_totals WHERE producer_id = ?').run(producerId);
      db.prepare('UPDATE producers SET community_id = ? WHERE id = ?').run(community.id, producerId);
    }
    replaceMonthlyTotals(db, producerId, request.months);
    db.prepare('UPDATE producers SET last_sync_at = ? WHERE id = ?').run(now, producerId);

    const months = averagesOfOthers(db, community.id, producerId, request.months.map(({ month }) => month));
    return { ok: true, response: { communityName: community.name, syncedAt: now, months } };
  });
}
