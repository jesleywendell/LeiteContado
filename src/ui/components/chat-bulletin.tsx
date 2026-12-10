import { Lightbulb, Square, Volume2 } from 'lucide-react';
import type { Bulletin } from '../../domain/bulletin';
import { formatLitres, formatMoney } from '../../domain/format';
import { fortnightLabel } from '../../domain/fortnight';
import { buildSpokenBulletin } from '../../domain/spoken-bulletin';
import { chooseTip } from '../../domain/tip';
import { useSpeech } from '../hooks/use-speech';
import { Button } from './button';
import { CategoryBars } from './category-bars';
import { Notice } from './notice';
import { Semaphore } from './semaphore';

type BulletinViewProps = { bulletin: Bulletin; producerName: string };

function Bubble({ children }: { children: React.ReactNode }) {
  return <div className="rounded-3xl rounded-tl-md bg-white p-4 shadow">{children}</div>;
}

function Value({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
      <span>{label}</span>
      <strong className="text-2xl">{children}</strong>
    </p>
  );
}

function Comparison({ bulletin }: { bulletin: Bulletin }) {
  const { rationPerLitre, neighborsRationPerLitre } = bulletin;

  if (neighborsRationPerLitre === null) return <p>Ainda não há vizinhos suficientes para comparar.</p>;

  return (
    <>
      <p className="font-extrabold">Ração por litro de leite</p>
      <Value label="A sua">{rationPerLitre === null ? 'sem anotação' : formatMoney(rationPerLitre)}</Value>
      <Value label="Média dos vizinhos">{formatMoney(neighborsRationPerLitre)}</Value>
      <p>Os vizinhos aparecem só na média, sem nomes.</p>
    </>
  );
}

export function ChatBulletin({ bulletin, producerName }: BulletinViewProps) {
  const { isSupported, isSpeaking, speak, stop } = useSpeech();
  const { litres, revenue, totalExpenses, costPerLitre, marginPerLitre, status } = bulletin;
  const firstName = producerName.split(' ')[0] ?? producerName;

  return (
    <article aria-label="Boletim em formato de conversa" className="flex flex-col gap-3 rounded-3xl bg-[#e7ddd1] p-3">
      <header className="rounded-2xl bg-campo-escuro px-4 py-3 text-white">
        <p className="text-xl font-extrabold">Leite Contado</p>
        <p>Boletim do leite</p>
      </header>

      <Bubble>
        <p className="text-xl font-extrabold">Olá, {firstName}!</p>
        <p>
          Quinzena de {fortnightLabel(bulletin.fortnightId)}
          {bulletin.isClosed ? '.' : ' (ainda em andamento).'}
        </p>
      </Bubble>

      {isSupported ? (
        <Button
          variant="success"
          icon={isSpeaking ? Square : Volume2}
          className="min-h-20 text-xl"
          onClick={() => (isSpeaking ? stop() : speak(buildSpokenBulletin(bulletin, producerName)))}
        >
          {isSpeaking ? 'Parar' : 'Ouvir o boletim'}
        </Button>
      ) : (
        <Notice tone="info">Este navegador não consegue ler em voz alta.</Notice>
      )}

      <Bubble>
        <Value label="Leite entregue">{formatLitres(litres)}</Value>
        <Value label={bulletin.isClosed ? 'Você recebe' : 'A receber até agora'}>{formatMoney(revenue)}</Value>
        <p>Preço do litro: {formatMoney(bulletin.pricePerLitre)}</p>
      </Bubble>

      <Bubble>
        <Value label="Gastos anotados">{formatMoney(totalExpenses)}</Value>
        <CategoryBars totals={bulletin.expensesByCategory} />
      </Bubble>

      <Bubble>
        <div className="flex flex-col gap-2">
          <Semaphore status={status} />
          {costPerLitre !== null && marginPerLitre !== null && (
            <>
              <Value label="Cada litro custou">{formatMoney(costPerLitre)}</Value>
              <Value label={marginPerLitre < 0 ? 'Faltou por litro' : 'Sobrou por litro'}>
                {formatMoney(Math.abs(marginPerLitre))}
              </Value>
            </>
          )}
        </div>
      </Bubble>

      <Bubble>
        <Comparison bulletin={bulletin} />
      </Bubble>

      <Bubble>
        <p className="flex items-center gap-2 font-extrabold">
          <Lightbulb aria-hidden className="size-6 shrink-0 text-ouro" />
          Dica
        </p>
        <p className="text-xl">{chooseTip(bulletin).text}</p>
      </Bubble>
    </article>
  );
}
