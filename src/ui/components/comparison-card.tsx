import { ArrowDown, ArrowUp, Equal, type LucideIcon } from 'lucide-react';
import { MIN_OTHERS_FOR_AVERAGE } from '../../api/contract';
import { compareWithCommunity, type CategoryComparison, type Standing } from '../../domain/comparison';
import { formatMoney } from '../../domain/format';
import { monthLabel, type MonthId } from '../../domain/month';
import { replyToMonth } from '../../domain/replies';
import { sumOf, type CategoryTotals } from '../../domain/totals';
import { CATEGORY_LABELS, type CommunityMonth } from '../../domain/types';
import { toHash } from '../navigation';
import { Bar } from './bar';
import { buttonClasses } from './button-classes';
import { Card } from './card';
import { Notice } from './notice';
import { ReplyCard } from './reply-card';

type ComparisonCardProps = {
  month: MonthId;
  own: CategoryTotals;
  /** What the last sync said about this month. Undefined when there is nothing yet. */
  community: CommunityMonth | undefined;
  hasCommunity: boolean;
  hasSynced: boolean;
};

type StandingView = { icon: LucideIcon; className: string; text: (difference: number) => string };

/** Color never carries the meaning alone: there is always an arrow and words. */
const STANDING_VIEWS: Record<Standing, StandingView> = {
  acima: { icon: ArrowUp, className: 'text-perigo', text: (difference) => `${formatMoney(difference)} a mais` },
  perto: { icon: Equal, className: 'text-tinta', text: () => 'Perto da média' },
  abaixo: { icon: ArrowDown, className: 'text-campo-escuro', text: (difference) => `${formatMoney(-difference)} a menos` },
};

function CategoryRow({ row, scale }: { row: CategoryComparison; scale: number }) {
  const { icon: StandingIcon, className, text } = STANDING_VIEWS[row.standing];

  return (
    <li className="flex flex-col gap-1 py-3">
      <strong>{CATEGORY_LABELS[row.category]}</strong>
      <span className={`inline-flex items-center gap-1 font-extrabold ${className}`}>
        <StandingIcon aria-hidden className="size-5" />
        {text(row.difference)}
      </span>
      <Bar share={row.mine / scale} tone="mine" />
      <Bar share={row.average / scale} tone="average" />
      <p>
        Você {formatMoney(row.mine)} · Média {formatMoney(row.average)}
      </p>
    </li>
  );
}

function Legend() {
  return (
    <p className="flex flex-wrap gap-x-5">
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className="size-4 rounded-full bg-marca" />
        Você
      </span>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className="size-4 rounded-full bg-tinta/45" />
        Média dos outros
      </span>
    </p>
  );
}

export function ComparisonCard({ month, own, community, hasCommunity, hasSynced }: ComparisonCardProps) {
  const title = `Comparação de ${monthLabel(month)}`;

  if (!hasCommunity) {
    return (
      <Card title={title} tone="pessego">
        <p>
          Você gastou <strong>{formatMoney(sumOf(own))}</strong> neste mês. Entre em uma comunidade para ver como isso se
          compara com a média dos outros produtores.
        </p>
        <a href={toHash({ page: 'comunidade' })} className={buttonClasses('primary')}>
          Entrar em uma comunidade
        </a>
      </Card>
    );
  }

  if (!community) {
    return (
      <Card title={title} tone="pessego">
        <p>
          Você gastou <strong>{formatMoney(sumOf(own))}</strong> neste mês.
        </p>
        <Notice tone="info">
          {hasSynced
            ? `Ainda não há média deste mês. Ela aparece quando pelo menos ${MIN_OTHERS_FOR_AVERAGE} outros produtores da comunidade enviarem seus totais.`
            : 'A comparação aparece depois da primeira sincronização. Só nesse momento é preciso internet.'}
        </Notice>
      </Card>
    );
  }

  const comparison = compareWithCommunity(own, community);
  const scale = Math.max(1, ...comparison.categories.flatMap(({ mine, average }) => [mine, average]));

  return (
    <Card title={title} tone="pessego">
      <div className="grid grid-cols-2 gap-x-4">
        <p>Você gastou</p>
        <p>Média dos outros</p>
        <p className="titulo text-2xl">{formatMoney(comparison.mine)}</p>
        <p className="titulo text-2xl">{formatMoney(comparison.average)}</p>
      </div>

      <ReplyCard
        reply={replyToMonth(month, comparison)}
        tone={comparison.standing === 'acima' ? 'manteiga' : 'folha'}
        listenLabel="Ouvir a comparação"
      />

      <h3 className="titulo text-xl">Por tipo de gasto</h3>
      <Legend />
      <ul className="divide-y divide-tinta/10">
        {comparison.categories.map((row) => (
          <CategoryRow key={row.category} row={row} scale={scale} />
        ))}
      </ul>
    </Card>
  );
}
