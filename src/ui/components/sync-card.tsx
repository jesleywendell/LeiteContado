import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { hasUnsentChanges, syncNow } from '../../data/sync';
import { formatCommunityCode } from '../../domain/community-code';
import { formatMoment } from '../../domain/format';
import type { Expense } from '../../domain/types';
import { useAction } from '../hooks/use-action';
import type { SignedInData } from '../hooks/use-app-data';
import { useOnline } from '../hooks/use-online';
import { Button } from './button';
import { Card } from './card';
import { Notice } from './notice';

/** Where the numbers of the others come from, when they were fetched, and the button to fetch them now. */
export function SyncCard({ profile, expenses, syncState }: Pick<SignedInData, 'profile' | 'syncState'> & { expenses: Expense[] }) {
  const isOnline = useOnline();
  const [isSyncing, setIsSyncing] = useState(false);
  const { errorMessage, run } = useAction();

  if (!profile.communityCode) return null;

  const name = syncState?.averages.communityName ?? `Código ${formatCommunityCode(profile.communityCode)}`;
  const hasPending = hasUnsentChanges(syncState, expenses, Date.now());

  async function sync() {
    setIsSyncing(true);
    await run(() => syncNow());
    setIsSyncing(false);
  }

  return (
    <Card title="Sincronização">
      <p>
        Comunidade: <strong>{name}</strong>
      </p>
      <p>
        {syncState
          ? `Última sincronização: ${formatMoment(syncState.averages.syncedAt)}.`
          : 'Ainda não sincronizou. Precisa de internet uma vez.'}{' '}
        {hasPending ? 'Há novidades para enviar.' : 'Tudo enviado.'}
      </p>
      {!isOnline && (
        <Notice tone="info">
          Sem internet agora. O aplicativo continua funcionando, com a média da última sincronização. Quando a internet
          voltar, ele sincroniza sozinho.
        </Notice>
      )}
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      <Button variant="secondary" icon={RefreshCw} disabled={!isOnline || isSyncing} onClick={() => void sync()}>
        {isSyncing ? 'Sincronizando…' : 'Sincronizar agora'}
      </Button>
    </Card>
  );
}
