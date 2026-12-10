import { Screen } from '../components/screen';
import { ProducerPictogram } from '../components/pictograms';
import type { AppData } from '../hooks/use-app-data';
import { toHash } from '../navigation';

const TILE_TONES = ['bg-pessego', 'bg-manteiga', 'bg-campo-claro'];

export function ProducerPickerScreen({ data }: { data: AppData }) {
  return (
    <Screen title="Quem é você?" backTo={{ page: 'inicio' }}>
      <nav aria-label="Produtores" className="flex flex-col gap-3">
        {data.producers.map(({ id, name }, index) => (
          <a
            key={id}
            href={toHash({ page: 'produtor', producerId: id })}
            className={`titulo flex min-h-20 items-center gap-4 rounded-[1.75rem] px-4 text-2xl active:scale-[0.98] ${TILE_TONES[index % TILE_TONES.length]}`}
          >
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white">
              <ProducerPictogram aria-hidden className="size-9" />
            </span>
            {name}
            <span aria-hidden className="ml-auto">→</span>
          </a>
        ))}
      </nav>
    </Screen>
  );
}
