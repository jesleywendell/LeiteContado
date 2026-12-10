import type { MarginStatus } from '../../domain/calculations';
import { STATUS_STYLES } from './status';

export function Semaphore({ status }: { status: MarginStatus | null }) {
  const { title, meaning, icon: Icon, className } = STATUS_STYLES[status ?? 'sem-dados'];

  return (
    <p className={`flex items-center gap-3 rounded-3xl p-4 [print-color-adjust:exact] ${className}`}>
      <Icon aria-hidden className="size-10 shrink-0" />
      <span className="titulo text-xl">
        {title}: {meaning.toLowerCase()}
      </span>
    </p>
  );
}
