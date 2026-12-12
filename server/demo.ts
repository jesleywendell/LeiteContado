import { DEMO_COMMUNITY_CODE, DEMO_COMMUNITY_NAME, demoNeighbours } from '../src/api/demo-community';
import { addProducer, createCommunity, findCommunity, replaceMonthlyTotals } from './community';
import { inTransaction, type Db } from './db';

/** The fictitious community of the presentation, with seven neighbours. Written once. */
export function seedDemo(db: Db, now: number): void {
  if (findCommunity(db, DEMO_COMMUNITY_CODE)) return;

  inTransaction(db, () => {
    const community = createCommunity(db, DEMO_COMMUNITY_NAME, now, DEMO_COMMUNITY_CODE);
    demoNeighbours(now).forEach((months, neighbour) => {
      const producerId = addProducer(db, community.id, `demo-neighbour-${neighbour}-fictitious-device-key`, now);
      replaceMonthlyTotals(db, producerId, months);
    });
  });
}
