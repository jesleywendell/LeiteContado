import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate, type Route } from '../navigation';
import { Button } from './button';

export function DemoBadge() {
  return (
    <span className="inline-block rounded-full border-2 border-ouro bg-ouro-claro px-3 py-0.5 font-bold">
      Dados de demonstração
    </span>
  );
}

type ScreenProps = {
  title: string;
  backTo: Route;
  wide?: boolean;
  children: ReactNode;
};

export function Screen({ title, backTo, wide = false, children }: ScreenProps) {
  const width = wide ? 'max-w-4xl' : 'max-w-xl';

  return (
    <>
      <header className="border-b-4 border-leite bg-white print:hidden">
        <div className={`mx-auto flex flex-col gap-2 p-3 ${width}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(backTo)}>
              Voltar
            </Button>
            <DemoBadge />
          </div>
          <h1 className="text-2xl font-extrabold text-leite">{title}</h1>
        </div>
      </header>
      <main className={`mx-auto flex flex-col gap-4 p-3 pb-12 print:max-w-none print:p-0 ${width}`}>{children}</main>
    </>
  );
}
