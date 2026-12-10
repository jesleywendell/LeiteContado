import { FileText, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { buildBulletin } from '../../domain/bulletin';
import { latestPayment, listFortnights } from '../../domain/closing';
import type { Producer } from '../../domain/types';
import { Button } from '../components/button';
import { ChatBulletin } from '../components/chat-bulletin';
import { FortnightSelect } from '../components/fortnight-select';
import { PrintedSheet } from '../components/printed-sheet';
import { Screen } from '../components/screen';
import type { AppData } from '../hooks/use-app-data';

const FORMATS = [
  { id: 'chat', label: 'Mensagem', icon: MessageCircle },
  { id: 'sheet', label: 'Ficha impressa', icon: FileText },
] as const;

type Format = (typeof FORMATS)[number]['id'];

export function BulletinScreen({ data, producer }: { data: AppData; producer: Producer }) {
  const [format, setFormat] = useState<Format>('chat');
  const [chosen, setChosen] = useState<string | null>(null);

  const fortnightId = chosen ?? latestPayment(data.closures, Date.now());
  const bulletin = buildBulletin(data, producer.id, fortnightId);

  return (
    <Screen title={`Boletim de ${producer.name}`} backTo={{ page: 'produtor', producerId: producer.id }}>
      <FortnightSelect
        options={listFortnights(data.deliveries, data.expenses, Date.now())}
        closedIds={new Set(data.closures.map((closure) => closure.fortnightId))}
        value={fortnightId}
        onChange={setChosen}
      />
      <div className="grid grid-cols-2 gap-2 print:hidden">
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

      {format === 'chat' ? (
        <ChatBulletin key={fortnightId} bulletin={bulletin} producerName={producer.name} />
      ) : (
        <PrintedSheet
          bulletin={bulletin}
          producerName={producer.name}
          associationName={data.settings.associationName}
        />
      )}
    </Screen>
  );
}
