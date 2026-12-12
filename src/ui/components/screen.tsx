import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate, type Route } from '../navigation';
import { Button } from './button';
import { DemoBadge } from './demo-badge';

type ScreenProps = {
  title: string;
  backTo: Route;
  isDemo: boolean;
  children: ReactNode;
};

export function Screen({ title, backTo, isDemo, children }: ScreenProps) {
  return (
    <>
      <header className="bg-marca text-white">
        <div className="mx-auto flex max-w-xl flex-col gap-3 px-4 pt-4 pb-1">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(backTo)}>
              Voltar
            </Button>
            {isDemo && <DemoBadge />}
          </div>
          <h1 className="titulo text-3xl">{title}</h1>
        </div>
      </header>
      <div aria-hidden className="onda bg-marca" />
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2 pb-12">{children}</main>
    </>
  );
}
