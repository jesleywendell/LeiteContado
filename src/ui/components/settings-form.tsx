import { Check, Settings as SettingsIcon } from 'lucide-react';
import { useState } from 'react';
import { updateSettings } from '../../data/repository';
import { parseDecimal } from '../../domain/numbers';
import type { Settings } from '../../domain/types';
import { useAction } from '../hooks/use-action';
import { Button } from './button';
import { Field } from './field';
import { Notice } from './notice';

const toText = (value: number): string => String(Math.round(value * 100) / 100).replace('.', ',');

export function SettingsForm({ settings }: { settings: Settings }) {
  const [price, setPrice] = useState(toText(settings.pricePerLitre));
  const [green, setGreen] = useState(toText(settings.greenMarginRatio * 100));
  const [yellow, setYellow] = useState(toText(settings.yellowMarginRatio * 100));
  const [wasSaved, setWasSaved] = useState(false);
  const { errorMessage, run } = useAction();

  async function save() {
    setWasSaved(
      await run(() =>
        updateSettings({
          pricePerLitre: parseDecimal(price) ?? Number.NaN,
          greenMarginRatio: (parseDecimal(green) ?? Number.NaN) / 100,
          yellowMarginRatio: (parseDecimal(yellow) ?? Number.NaN) / 100,
        }),
      ),
    );
  }

  return (
    <details className="rounded-3xl border border-slate-300 bg-white p-4">
      <summary className="flex min-h-14 cursor-pointer items-center gap-2 text-xl font-extrabold">
        <SettingsIcon aria-hidden className="size-6" />
        Ajustes: preço do leite e semáforo
      </summary>
      <form
        className="flex flex-col gap-3 pt-3"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Field label="Preço do litro (R$)" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        <Field
          label="Verde quando sobra pelo menos (% do preço)"
          inputMode="decimal"
          value={green}
          onChange={(e) => setGreen(e.target.value)}
        />
        <Field
          label="Amarelo quando sobra pelo menos (% do preço); abaixo disso, vermelho"
          inputMode="decimal"
          value={yellow}
          onChange={(e) => setYellow(e.target.value)}
        />
        <p>Quinzenas já fechadas continuam com o preço do dia do fechamento.</p>
        {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
        {wasSaved && <Notice tone="success">Ajustes salvos.</Notice>}
        <Button type="submit" icon={Check}>
          Salvar ajustes
        </Button>
      </form>
    </details>
  );
}
