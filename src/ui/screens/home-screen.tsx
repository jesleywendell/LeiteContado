import { RotateCcw, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { resetDemo } from '../../data/seed';
import { ConfirmButton } from '../components/confirm-button';
import { Notice } from '../components/notice';
import { ChurnPictogram, ProducerPictogram, TankPictogram, type Icon } from '../components/pictograms';
import { DemoBadge } from '../components/screen';
import { useAction } from '../hooks/use-action';
import { toHash, type Route } from '../navigation';

type Profile = { route: Route; title: string; description: string; icon: Icon; tile: string; ink: string };

const PROFILES: Profile[] = [
  {
    route: { page: 'operador' },
    title: 'Operador do tanque',
    description: 'Anotar o leite entregue',
    icon: ChurnPictogram,
    tile: 'bg-pessego',
    ink: 'text-marca',
  },
  {
    route: { page: 'produtores' },
    title: 'Produtor',
    description: 'Falar gastos e ver o boletim',
    icon: ProducerPictogram,
    tile: 'bg-manteiga',
    ink: 'text-tinta',
  },
  {
    route: { page: 'painel' },
    title: 'Associação',
    description: 'Ver o resumo do tanque',
    icon: TankPictogram,
    tile: 'bg-campo-claro',
    ink: 'text-campo-escuro',
  },
];

export function HomeScreen() {
  const { errorMessage, run } = useAction();
  const [wasReset, setWasReset] = useState(false);

  return (
    <div className="flex flex-col lg:grid lg:min-h-screen lg:grid-cols-2">
      <header className="flex flex-col text-white lg:justify-center lg:bg-marca">
        <div className="bg-marca px-6 pt-10 pb-2 lg:px-12">
          <div className="mx-auto flex max-w-md flex-col items-start gap-5">
            <h1 className="w-full">
              <img src="/logo-white.svg" alt="Leite Contado" className="w-full max-w-xs lg:max-w-md" />
            </h1>
            <p className="titulo text-3xl">
              Cada litro anotado.
              <br />
              Cada real à vista.
            </p>
            <DemoBadge />
          </div>
        </div>
        <div aria-hidden className="onda bg-marca lg:hidden" />
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 pb-12 lg:justify-center">
        <nav aria-label="Escolha quem está usando" className="flex flex-col gap-3">
          <h2 className="titulo px-2 text-2xl">Quem está usando?</h2>
          {PROFILES.map(({ route, title, description, icon: ProfileIcon, tile, ink }) => (
            <a
              key={title}
              href={toHash(route)}
              className={`flex min-h-26 items-center gap-4 rounded-[1.75rem] px-4 py-3 active:scale-[0.98] ${tile}`}
            >
              <span className={`flex size-16 shrink-0 items-center justify-center rounded-full bg-white ${ink}`}>
                <ProfileIcon aria-hidden className="size-11" />
              </span>
              <span className="flex flex-col">
                <span className="titulo text-2xl">{title}</span>
                <span>{description}</span>
              </span>
              <span aria-hidden className="titulo ml-auto text-3xl">
                →
              </span>
            </a>
          ))}
        </nav>

        <p className="flex gap-3 px-2">
          <WifiOff aria-hidden className="mt-1 size-6 shrink-0" />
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
    </div>
  );
}
