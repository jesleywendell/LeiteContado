import { formatMoney } from '../../domain/format';
import { CATEGORY_IDS, CATEGORY_LABELS, type CategoryId } from '../../domain/types';

/** One bar per category with any spending, biggest first. Labels stay as real text. */
export function CategoryBars({ totals }: { totals: Record<CategoryId, number> }) {
  const spent = CATEGORY_IDS.filter((id) => totals[id] > 0).sort((a, b) => totals[b] - totals[a]);
  const biggest = Math.max(...spent.map((id) => totals[id]), 0);

  if (spent.length === 0) return <p>Nenhum gasto anotado.</p>;

  return (
    <ul className="flex flex-col gap-3">
      {spent.map((id) => {
        const width = `${(totals[id] / biggest) * 100}%`;

        return (
          <li key={id} className="flex flex-col gap-1">
            <span className="flex justify-between gap-3">
              <span>{CATEGORY_LABELS[id]}</span>
              <strong className="whitespace-nowrap">{formatMoney(totals[id])}</strong>
            </span>
            {/* Square where the bar starts, rounded where the value ends. */}
            <svg aria-hidden className="h-3 w-full border-l-2 border-slate-400 [print-color-adjust:exact]">
              <rect width={width} height="100%" rx="4" className="fill-leite" />
              <rect width="4" height="100%" className="fill-leite" />
            </svg>
          </li>
        );
      })}
    </ul>
  );
}
