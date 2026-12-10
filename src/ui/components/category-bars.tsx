import { formatMoney } from '../../domain/format';
import { CATEGORY_IDS, CATEGORY_LABELS, type CategoryId } from '../../domain/types';

/** One bar per category with any spending, biggest first. Labels stay as real text. */
export function CategoryBars({ totals }: { totals: Record<CategoryId, number> }) {
  const spent = CATEGORY_IDS.filter((id) => totals[id] > 0).sort((a, b) => totals[b] - totals[a]);
  const biggest = Math.max(...spent.map((id) => totals[id]), 0);

  if (spent.length === 0) return <p>Nenhum gasto anotado.</p>;

  return (
    <ul className="flex flex-col gap-2">
      {spent.map((id) => (
        <li key={id} className="flex flex-col gap-1">
          <span className="flex justify-between gap-3">
            <span>{CATEGORY_LABELS[id]}</span>
            <strong className="whitespace-nowrap">{formatMoney(totals[id])}</strong>
          </span>
          <svg aria-hidden className="h-3 w-full [print-color-adjust:exact]">
            <rect width="100%" height="100%" rx="6" className="fill-slate-200" />
            <rect width={`${(totals[id] / biggest) * 100}%`} height="100%" rx="6" className="fill-leite" />
          </svg>
        </li>
      ))}
    </ul>
  );
}
