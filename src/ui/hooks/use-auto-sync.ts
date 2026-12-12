import { useEffect } from 'react';
import { logError } from '../../data/error-log';
import { isSyncDue, syncNow } from '../../data/sync';
import { UserError } from '../../domain/types';
import type { AppData } from './use-app-data';
import { useOnline } from './use-online';

/**
 * Syncs by itself when the phone has internet and there is a reason: something changed, a new
 * month started, or the averages are a day old. Failing is fine: nothing depends on it.
 */
export function useAutoSync(data: AppData | undefined): void {
  const isOnline = useOnline();
  const communityCode = data?.profile?.communityCode ?? null;
  const expenses = data?.expenses;
  const syncState = data?.syncState ?? null;

  useEffect(() => {
    if (!isOnline || !communityCode || !expenses) return;
    if (!isSyncDue(syncState, expenses, Date.now())) return;
    syncNow().catch((error: unknown) => {
      // Not having internet or reaching the server is expected; anything else is a bug.
      if (!(error instanceof UserError)) void logError(error);
    });
  }, [isOnline, communityCode, expenses, syncState]);
}
