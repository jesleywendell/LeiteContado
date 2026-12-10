import { UserRound } from 'lucide-react';
import { Screen } from '../components/screen';
import type { AppData } from '../hooks/use-app-data';
import { toHash } from '../navigation';

export function ProducerPickerScreen({ data }: { data: AppData }) {
  return (
    <Screen title="Quem é você?" backTo={{ page: 'inicio' }}>
      <nav aria-label="Produtores" className="flex flex-col gap-3">
        {data.producers.map(({ id, name }) => (
          <a
            key={id}
            href={toHash({ page: 'produtor', producerId: id })}
            className="flex min-h-16 items-center gap-3 rounded-3xl border-2 border-leite bg-white px-4 text-xl font-extrabold text-leite active:bg-leite-claro"
          >
            <UserRound aria-hidden className="size-8 shrink-0" />
            {name}
          </a>
        ))}
      </nav>
    </Screen>
  );
}
