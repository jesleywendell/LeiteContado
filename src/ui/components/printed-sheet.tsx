import { Printer } from 'lucide-react';
import { useState } from 'react';
import type { Bulletin } from '../../domain/bulletin';
import { formatLitres, formatMoney } from '../../domain/format';
import { fortnightLabel } from '../../domain/fortnight';
import { describeProgress, goalTitle } from '../../domain/goal';
import { CATEGORY_IDS, CATEGORY_LABELS, type Goal } from '../../domain/types';
import { chooseTip } from '../../domain/tip';
import { Button } from './button';
import { Semaphore } from './semaphore';

const PAPERS = {
  A5: { printFontSize: '12px' },
  A4: { printFontSize: '17px' },
} as const;

type Paper = keyof typeof PAPERS;

type PrintedSheetProps = {
  bulletin: Bulletin;
  producerName: string;
  associationName: string;
  goal: Goal | null;
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b border-slate-400">
      <th scope="row" className="py-1 pr-3 text-left font-normal">
        {label}
      </th>
      <td className="titulo py-1 text-right text-xl whitespace-nowrap">{value}</td>
    </tr>
  );
}

export function PrintedSheet({ bulletin, producerName, associationName, goal }: PrintedSheetProps) {
  const [paper, setPaper] = useState<Paper>('A5');
  const { litres, revenue, totalExpenses, costPerLitre, marginPerLitre, status, neighborsRationPerLitre } = bulletin;
  const money = (value: number | null) => (value === null ? '—' : formatMoney(value));

  return (
    <>
      <style>{`@media print { @page { size: ${paper} portrait; margin: 8mm; } html { font-size: ${PAPERS[paper].printFontSize}; } body { background: white; } }`}</style>

      <div className="flex flex-col gap-2 print:hidden">
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-2 font-bold">Tamanho do papel</legend>
          {(['A5', 'A4'] as const).map((option) => (
            <Button
              key={option}
              variant={paper === option ? 'primary' : 'secondary'}
              aria-pressed={paper === option}
              onClick={() => setPaper(option)}
            >
              {option === 'A5' ? 'Pequeno (A5)' : 'Grande (A4)'}
            </Button>
          ))}
        </fieldset>
        <Button variant="success" icon={Printer} className="min-h-20 text-xl" onClick={() => window.print()}>
          Imprimir ficha
        </Button>
      </div>

      <article
        aria-label="Ficha impressa"
        className="flex flex-col gap-3 rounded-[1.75rem] border-2 border-tinta/20 p-5 print:rounded-none print:border-0 print:p-0"
      >
        <header className="flex flex-col gap-1 border-b-4 border-marca pb-3">
          <img src="/logo.svg" alt="Leite Contado" className="h-16 w-auto self-start" />
          <p>{associationName}</p>
          <p className="font-bold">Dados de demonstração</p>
        </header>

        <div>
          <h2 className="titulo text-3xl">{producerName}</h2>
          <p>
            Boletim do leite · {fortnightLabel(bulletin.fortnightId)}
            {bulletin.isClosed ? '' : ' (em andamento)'}
          </p>
        </div>

        <Semaphore status={status} />

        <table className="w-full border-collapse">
          <tbody>
            <Row label="Leite entregue" value={formatLitres(litres)} />
            <Row label="Preço do litro" value={formatMoney(bulletin.pricePerLitre)} />
            <Row label="Valor do leite" value={formatMoney(revenue)} />
            <Row label="Gastos anotados" value={formatMoney(totalExpenses)} />
            {CATEGORY_IDS.filter((id) => bulletin.expensesByCategory[id] > 0).map((id) => (
              <Row key={id} label={`· ${CATEGORY_LABELS[id]}`} value={formatMoney(bulletin.expensesByCategory[id])} />
            ))}
            <Row label="Custo por litro" value={money(costPerLitre)} />
            <Row label="Sobra por litro" value={money(marginPerLitre)} />
            <Row label="Sua ração por litro" value={money(bulletin.rationPerLitre)} />
            <Row label="Ração por litro, média dos vizinhos" value={money(neighborsRationPerLitre)} />
          </tbody>
        </table>

        <div className="rounded-3xl border-2 border-tinta p-4">
          {goal && (
            <p className="mb-2">
              <strong>Meta: {goalTitle(goal)}.</strong> {describeProgress(goal, bulletin)}
            </p>
          )}
          <p className="titulo">Dica</p>
          <p>{chooseTip(bulletin).text}</p>
        </div>
      </article>
    </>
  );
}
