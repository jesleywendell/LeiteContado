import { Lightbulb, Square, Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Bulletin } from '../../domain/bulletin';
import type { Goal } from '../../domain/types';
import { formatLitres, formatMoney } from '../../domain/format';
import { fortnightLabel } from '../../domain/fortnight';
import { buildSpokenBulletin } from '../../domain/spoken-bulletin';
import { chooseTip } from '../../domain/tip';
import { useSpeech } from '../hooks/use-speech';
import { Button } from './button';
import { Card } from './card';
import { CategoryBars } from './category-bars';
import { GoalMeter } from './goal-meter';
import { Notice } from './notice';
import { STATUS_STYLES } from './status';

type BulletinViewProps = { bulletin: Bulletin; producerName: string };
type BulletinSummaryProps = BulletinViewProps & { goal: Goal | null };

/** The answer the producer is looking for, painted with the color of the semaphore. */
function Verdict({ bulletin, producerName }: BulletinViewProps) {
  const { status, marginPerLitre } = bulletin;
  const { title, meaning, icon: Icon, className } = STATUS_STYLES[status ?? 'sem-dados'];
  const firstName = producerName.split(' ')[0] ?? producerName;

  return (
    <div className="flex flex-col">
      <div className={`flex flex-col gap-2 rounded-t-[2rem] px-6 pt-6 ${className}`}>
        <p className="titulo text-2xl">Olá, {firstName}!</p>
        <p className="flex items-center gap-2 font-extrabold">
          <Icon aria-hidden className="size-7 shrink-0" />
          {title}: {meaning.toLowerCase()}
        </p>
        {marginPerLitre === null ? (
          <p className="titulo text-3xl">Anote o leite e os gastos para saber quanto sobra.</p>
        ) : (
          <div>
            <p className="titulo text-7xl">{formatMoney(Math.abs(marginPerLitre))}</p>
            <p className="titulo text-2xl">{marginPerLitre < 0 ? 'faltando em cada litro' : 'de sobra em cada litro'}</p>
          </div>
        )}
        <p>
          Quinzena de {fortnightLabel(bulletin.fortnightId)}
          {bulletin.isClosed ? '.' : ' (ainda em andamento).'}
        </p>
      </div>
      <div aria-hidden className={`onda ${className}`} />
    </div>
  );
}

function Figure({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <p className={`flex flex-col gap-1 rounded-[1.75rem] p-4 ${className}`}>
      <span>{label}</span>
      <strong className="titulo text-2xl whitespace-nowrap">{value}</strong>
    </p>
  );
}

function Value({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="flex flex-wrap items-baseline justify-between gap-x-2">
      <span>{label}</span>
      <strong className="titulo ml-auto text-2xl">{children}</strong>
    </p>
  );
}

function Comparison({ bulletin }: { bulletin: Bulletin }) {
  const { rationPerLitre, neighborsRationPerLitre } = bulletin;

  if (neighborsRationPerLitre === null) return <p>Ainda não há vizinhos suficientes para comparar.</p>;

  return (
    <>
      <Value label="A sua">{rationPerLitre === null ? 'sem anotação' : formatMoney(rationPerLitre)}</Value>
      <Value label="Média dos vizinhos">{formatMoney(neighborsRationPerLitre)}</Value>
      <p>Os vizinhos aparecem só na média, sem nomes.</p>
    </>
  );
}

export function BulletinSummary({ bulletin, producerName, goal }: BulletinSummaryProps) {
  const { isSupported, isSpeaking, speak, stop } = useSpeech();
  const { litres, revenue, totalExpenses, costPerLitre } = bulletin;

  return (
    <article aria-label="Boletim na tela" className="flex flex-col gap-3">
      <Verdict bulletin={bulletin} producerName={producerName} />

      {isSupported ? (
        <Button
          icon={isSpeaking ? Square : Volume2}
          className="titulo min-h-20 text-2xl"
          onClick={() => (isSpeaking ? stop() : speak(buildSpokenBulletin(bulletin, producerName, goal)))}
        >
          {isSpeaking ? 'Parar' : 'Ouvir o boletim'}
        </Button>
      ) : (
        <Notice tone="info">Este navegador não consegue ler em voz alta.</Notice>
      )}

      <div className="grid grid-cols-[2fr_3fr] gap-3">
        <Figure label="Entregou" value={formatLitres(litres)} className="bg-pessego" />
        <Figure
          label={bulletin.isClosed ? 'Você recebe' : 'A receber até agora'}
          value={formatMoney(revenue)}
          className="bg-campo-claro"
        />
      </div>
      <p className="px-2">Preço do litro: {formatMoney(bulletin.pricePerLitre)}</p>

      <Card tone="manteiga">
        <Value label="Gastos anotados">{formatMoney(totalExpenses)}</Value>
        <CategoryBars totals={bulletin.expensesByCategory} />
        {costPerLitre !== null && <Value label="Cada litro custou">{formatMoney(costPerLitre)}</Value>}
      </Card>

      <Card title="Ração por litro de leite" tone="pessego">
        <Comparison bulletin={bulletin} />
      </Card>

      {goal && (
        <Card title="Sua meta" tone="manteiga">
          <GoalMeter goal={goal} bulletin={bulletin} />
        </Card>
      )}

      <Card tone="folha">
        <h2 className="titulo flex items-center gap-2 text-2xl">
          <Lightbulb aria-hidden className="size-7 shrink-0" />
          Dica
        </h2>
        <p className="text-xl">{chooseTip(bulletin).text}</p>
      </Card>
    </article>
  );
}
