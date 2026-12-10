import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate, type Route } from '../navigation';
import { Button } from './button';

export function DemoBadge() {
  return <span className="inline-block rounded-full bg-manteiga px-2 py-0.5 font-bold text-tinta">Dados de demonstração</span>;
}

type ScreenProps = {
  title: string;
  backTo: Route;
  wide?: boolean;
  /** A white header, for screens whose own content brings the color. */
  plain?: boolean;
  children: ReactNode;
};

export function Screen({ title, backTo, wide = false, plain = false, children }: ScreenProps) {
  const width = wide ? 'max-w-4xl' : 'max-w-xl';

  return (
    <>
      <header className={`print:hidden ${plain ? '' : 'bg-marca text-white'}`}>
        <div className={`mx-auto flex flex-col gap-3 px-4 pt-4 pb-1 ${width}`}>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(backTo)}>
              Voltar
            </Button>
            <DemoBadge />
          </div>
          <h1 className="titulo text-3xl">{title}</h1>
        </div>
      </header>
      {!plain && <div aria-hidden className="onda bg-marca print:hidden" />}
      <main className={`mx-auto flex flex-col gap-4 px-4 pt-2 pb-12 print:max-w-none print:p-0 ${width}`}>{children}</main>
    </>
  );
}
