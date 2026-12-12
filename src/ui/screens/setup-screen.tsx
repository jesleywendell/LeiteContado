import { Check, Presentation, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { startDemo } from '../../data/demo';
import { createProfile } from '../../data/repository';
import { Button } from '../components/button';
import { Card } from '../components/card';
import { Field } from '../components/field';
import { Notice } from '../components/notice';
import { useAction } from '../hooks/use-action';

/** The first screen: just a name. The code of the community comes later, when there is internet. */
export function SetupScreen() {
  const [name, setName] = useState('');
  const { errorMessage, run } = useAction();

  return (
    <>
      <header className="bg-marca text-white">
        <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-8 pb-2">
          <h1>
            <img src="/logo-white.svg" alt="Leite Contado" className="w-full max-w-xs" />
          </h1>
          <p className="titulo text-3xl">
            Anote o gasto.
            <br />
            Compare com a comunidade.
          </p>
        </div>
      </header>
      <div aria-hidden className="onda bg-marca" />

      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2 pb-12">
        <p className="flex gap-3">
          <WifiOff aria-hidden className="mt-1 size-6 shrink-0" />
          Funciona sem internet. Os gastos ficam no seu celular, e a comparação se atualiza quando houver internet.
        </p>

        <Card title="Seu cadastro" tone="pessego">
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => createProfile(name));
            }}
          >
            <Field label="Seu nome" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
            {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
            <Button type="submit" variant="success" icon={Check} className="min-h-20 text-xl">
              Começar
            </Button>
          </form>
        </Card>

        <Button variant="secondary" icon={Presentation} onClick={() => void run(startDemo)}>
          Ver com dados de demonstração
        </Button>
      </main>
    </>
  );
}
