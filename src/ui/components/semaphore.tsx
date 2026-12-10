import type { MarginStatus } from '../../domain/calculations';
import { STATUS_STYLES } from './status';

export function Semaphore({ status }: { status: MarginStatus | null }) {
  const { title, meaning, icon: Icon, className } = STATUS_STYLES[status ?? 'sem-dados'];

  return (
    <p className={`flex items-center gap-3 rounded-2xl p-3 [print-color-adjust:exact] ${className}`}>
      <Icon aria-hidden className="size-10 shrink-0" />
      <span className="text-xl font-extrabold">
        {title}: {meaning.toLowerCase()}
      </span>
    </p>
  );
}
