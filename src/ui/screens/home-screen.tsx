import { Mic } from 'lucide-react';
import { useId, useState } from 'react';
import { recentMonths, monthLabel, monthOf } from '../../domain/month';
import { SYNC_WINDOW_MONTHS } from '../../domain/sync-payload';
import { totalsByMonth } from '../../domain/totals';
import { buttonClasses } from '../components/button-classes';
import { ComparisonCard } from '../components/comparison-card';
import { DemoBadge } from '../components/demo-badge';
import { ExpenseList } from '../components/expense-list';
import { CONTROL_CLASSES } from '../components/field';
import { OnlineBadge } from '../components/online-badge';
import { SyncCard } from '../components/sync-card';
import type { SignedInData } from '../hooks/use-app-data';
import { toHash } from '../navigation';

export function HomeScreen({ data }: { data: SignedInData }) {
  const { profile, expenses, syncState } = data;
  const [month, setMonth] = useState(() => monthOf(Date.now()));
  const monthFieldId = useId();

  const monthOptions = recentMonths(Date.now(), SYNC_WINDOW_MONTHS).reverse();
  const ofMonth = expenses.filter(({ spentAt }) => monthOf(spentAt) === month).sort((a, b) => b.spentAt - a.spentAt);

  return (
    <>
      <header className="bg-marca text-white">
        <div className="mx-auto flex max-w-xl flex-col gap-3 px-4 pt-4 pb-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1>
              <img src="/logo-white.svg" alt="Leite Contado" className="h-10 w-auto" />
            </h1>
            <OnlineBadge />
          </div>
          <p className="titulo text-3xl">Olá, {profile.name}</p>
          {profile.isDemo && (
            <div>
              <DemoBadge />
            </div>
          )}
        </div>
      </header>
      <div aria-hidden className="onda bg-marca" />

      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2 pb-12">
        <a
          href={toHash({ page: 'anotar', phrase: null })}
          className="titulo flex min-h-24 items-center justify-center gap-3 rounded-[1.75rem] bg-marca px-4 text-center text-2xl text-white active:scale-[0.98]"
        >
          <Mic aria-hidden className="size-8 shrink-0" />
          Anotar um gasto
        </a>

        <div className="flex flex-col gap-1">
          <label htmlFor={monthFieldId} className="font-bold">
            Mês
          </label>
          <select id={monthFieldId} className={CONTROL_CLASSES} value={month} onChange={(event) => setMonth(event.target.value)}>
            {monthOptions.map((id) => (
              <option key={id} value={id}>
                {monthLabel(id)}
              </option>
            ))}
          </select>
        </div>

        <ComparisonCard
          month={month}
          own={totalsByMonth(ofMonth)[month] ?? {}}
          community={syncState?.averages.months[month]}
          hasCommunity={profile.communityCode !== null}
          hasSynced={syncState !== null}
        />
        <ExpenseList expenses={ofMonth} month={month} />
        <SyncCard profile={profile} expenses={expenses} syncState={syncState} />

        <a href={toHash({ page: 'comunidade' })} className={buttonClasses('secondary')}>
          Comunidade e privacidade
        </a>
      </main>
    </>
  );
}
