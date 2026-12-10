import { FileText, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { buildBulletin } from '../../domain/bulletin';
import { latestPayment, listFortnights } from '../../domain/closing';
import type { Producer } from '../../domain/types';
import { Button } from '../components/button';
import { BulletinSummary } from '../components/bulletin-summary';
import { FortnightSelect } from '../components/fortnight-select';
import { PrintedSheet } from '../components/printed-sheet';
import { Screen } from '../components/screen';
import type { AppData } from '../hooks/use-app-data';

const FORMATS = [
  { id: 'summary', label: 'Na tela', icon: Smartphone },
  { id: 'sheet', label: 'Ficha impressa', icon: FileText },
] as const;

type Format = (typeof FORMATS)[number]['id'];

export function BulletinScreen({ data, producer }: { data: AppData; producer: Producer }) {
  const [format, setFormat] = useState<Format>('summary');
  const [chosen, setChosen] = useState<string | null>(null);

  const fortnightId = chosen ?? latestPayment(data.closures, Date.now());
  const bulletin = buildBulletin(data, producer.id, fortnightId);
  const goal = data.goals.find((candidate) => candidate.producerId === producer.id) ?? null;

  return (
    <Screen title={`Boletim de ${producer.name}`} backTo={{ page: 'produtor', producerId: producer.id }} plain>
      {format === 'summary' ? (
        <BulletinSummary key={fortnightId} bulletin={bulletin} producerName={producer.name} goal={goal} />
      ) : (
        <PrintedSheet
          bulletin={bulletin}
          producerName={producer.name}
          associationName={data.settings.associationName}
          goal={goal}
        />
      )}

      <div className="mt-4 flex flex-col gap-3 print:hidden">
        <FortnightSelect
          options={listFortnights(data.deliveries, data.expenses, Date.now())}
          closedIds={new Set(data.closures.map((closure) => closure.fortnightId))}
          value={fortnightId}
          onChange={setChosen}
        />
        <div className="grid grid-cols-2 gap-2">
          {FORMATS.map(({ id, label, icon }) => (
            <Button
              key={id}
              icon={icon}
              variant={format === id ? 'primary' : 'secondary'}
              aria-pressed={format === id}
              onClick={() => setFormat(id)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </Screen>
  );
}
