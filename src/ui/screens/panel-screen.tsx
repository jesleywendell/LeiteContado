import { Download } from 'lucide-react';
import { useState } from 'react';
import { buildAssociationSummary, type AssociationSummary, type SemaphoreKey } from '../../domain/association';
import { latestPayment, listFortnights } from '../../domain/closing';
import { buildClosingCsv } from '../../domain/csv';
import { formatLitres, formatMoney } from '../../domain/format';
import { Button } from '../components/button';
import { Card } from '../components/card';
import { CategoryBars } from '../components/category-bars';
import { FortnightSelect } from '../components/fortnight-select';
import { Screen } from '../components/screen';
import { SettingsForm } from '../components/settings-form';
import { STATUS_STYLES } from '../components/status';
import { Tally } from '../components/tally';
import type { AppData } from '../hooks/use-app-data';

const STATUS_ORDER: readonly SemaphoreKey[] = ['verde', 'amarelo', 'vermelho', 'sem-dados'];

const moneyOrDash = (value: number | null): string => (value === null ? '—' : formatMoney(value));

function Score({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className={`flex flex-col justify-between gap-1 rounded-[1.75rem] p-4 ${className}`}>
      <dt>{label}</dt>
      <dd className="titulo text-3xl">{value}</dd>
    </div>
  );
}

function SemaphoreDistribution({ counts }: { counts: AssociationSummary['statusCounts'] }) {
  const present = STATUS_ORDER.filter((status) => counts[status] > 0);

  if (present.length === 0) return <p>Ninguém entregou leite nesta quinzena.</p>;

  return (
    <>
      <ul className="flex flex-col divide-y-2 divide-white">
        {present.map((status) => {
          const { title, meaning, icon: Icon, className, ink } = STATUS_STYLES[status];

          return (
            <li key={status} className="flex flex-col gap-2 py-3">
              <div className="flex items-center gap-3">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${className}`}>
                  <Icon aria-hidden className="size-6" />
                </span>
                <span>
                  <strong>{title}</strong> ({meaning.toLowerCase()})
                </span>
                <strong className="ml-auto whitespace-nowrap">
                  {counts[status]} {counts[status] === 1 ? 'produtor' : 'produtores'}
                </strong>
              </div>
              <div className={`pl-13 ${ink}`}>
                <Tally count={counts[status]} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function downloadCsv(content: string, fileName: string) {
  // The byte order mark makes Excel read the accents correctly.
  const url = URL.createObjectURL(new Blob(['﻿', content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function PanelScreen({ data }: { data: AppData }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const fortnightId = chosen ?? latestPayment(data.closures, Date.now());
  const summary = buildAssociationSummary(data, fortnightId);
  const closedIds = new Set(data.closures.map((closure) => closure.fortnightId));

  return (
    <Screen title="Painel da associação" backTo={{ page: 'inicio' }} wide>
      <p className="font-bold">{data.settings.associationName}</p>
      <FortnightSelect
        options={listFortnights(data.deliveries, data.expenses, Date.now())}
        closedIds={closedIds}
        value={fortnightId}
        onChange={setChosen}
      />

      <dl className="grid grid-cols-2 gap-3">
        <Score label="Leite no tanque" value={formatLitres(summary.totalLitres)} className="bg-pessego" />
        <Score label="Produtores ativos" value={String(summary.activeProducers)} className="bg-manteiga" />
        <Score label="Custo médio por litro" value={moneyOrDash(summary.averageCostPerLitre)} className="bg-areia" />
        <Score label="Sobra média por litro" value={moneyOrDash(summary.averageMarginPerLitre)} className="bg-campo-claro" />
      </dl>

      <Card title="Produtores por sinal do semáforo">
        <SemaphoreDistribution counts={summary.statusCounts} />
        <p>Os nomes não aparecem.</p>
      </Card>

      <Card title="Gastos do tanque por tipo">
        <CategoryBars totals={summary.expensesByCategory} />
      </Card>

      <Card title="Fechamento da quinzena">
        <p>
          Planilha com os litros e o valor a pagar a cada produtor. Os gastos não vão na planilha.
          {closedIds.has(fortnightId) ? '' : ' Esta quinzena ainda está aberta: os valores podem mudar.'}
        </p>
        <Button
          icon={Download}
          disabled={summary.totalLitres === 0}
          onClick={() =>
            downloadCsv(buildClosingCsv(data, fortnightId), `leite-contado-demonstracao-${fortnightId}.csv`)
          }
        >
          Baixar planilha (CSV)
        </Button>
      </Card>

      <SettingsForm settings={data.settings} />
    </Screen>
  );
}
