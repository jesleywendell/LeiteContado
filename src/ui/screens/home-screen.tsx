import { ChartColumn, Milk, RotateCcw, UserRound, WifiOff, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { resetDemo } from '../../data/seed';
import { ConfirmButton } from '../components/confirm-button';
import { Notice } from '../components/notice';
import { DemoBadge } from '../components/screen';
import { useAction } from '../hooks/use-action';
import { toHash, type Route } from '../navigation';

const PROFILES: { route: Route; title: string; description: string; icon: LucideIcon }[] = [
  { route: { page: 'operador' }, title: 'Operador do tanque', description: 'Anotar o leite entregue', icon: Milk },
  { route: { page: 'produtores' }, title: 'Produtor', description: 'Falar gastos e ver o boletim', icon: UserRound },
  { route: { page: 'painel' }, title: 'Associação', description: 'Ver o resumo do tanque', icon: ChartColumn },
];

export function HomeScreen() {
  const { errorMessage, run } = useAction();
  const [wasReset, setWasReset] = useState(false);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 pb-12">
      <header className="flex flex-col items-center gap-3 pt-4 text-center">
        <h1>
          <img src="/logo.svg" alt="Leite Contado" className="h-20 w-auto max-w-full" />
        </h1>
        <p className="text-xl font-semibold">O leite anotado no tanque vira o boletim do produtor.</p>
        <DemoBadge />
      </header>

      <nav aria-label="Escolha quem está usando" className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold">Quem está usando?</h2>
        {PROFILES.map(({ route, title, description, icon: Icon }) => (
          <a
            key={title}
            href={toHash(route)}
            className="flex min-h-24 items-center gap-4 rounded-3xl border-2 border-leite bg-white p-4 active:bg-leite-claro"
          >
            <Icon aria-hidden className="size-10 shrink-0 text-leite" />
            <span className="flex flex-col">
              <span className="text-xl font-extrabold text-leite">{title}</span>
              <span>{description}</span>
            </span>
          </a>
        ))}
      </nav>

      <p className="flex gap-3 rounded-2xl bg-leite-claro p-4">
        <WifiOff aria-hidden className="mt-1 size-6 shrink-0 text-leite" />
        Funciona sem internet. Só para falar com o microfone é preciso internet.
      </p>

      <ConfirmButton
        label="Reiniciar demonstração"
        question="Apagar o que foi anotado e voltar aos dados de demonstração?"
        confirmLabel="Sim"
        icon={RotateCcw}
        onConfirm={() => void run(() => resetDemo()).then(setWasReset)}
      />
      {wasReset && <Notice tone="success">Demonstração reiniciada.</Notice>}
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
    </main>
  );
}
