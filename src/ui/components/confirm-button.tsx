import type { LucideIcon } from 'lucide-react';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from './button';

type ConfirmButtonProps = {
  label: string;
  question: string;
  confirmLabel: string;
  icon: LucideIcon;
  variant?: 'primary' | 'secondary' | 'danger';
  accessibleLabel?: string;
  onConfirm: () => void;
};

/** Asks before doing something that cannot be undone with a single tap. */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  icon,
  variant = 'secondary',
  accessibleLabel,
  onConfirm,
}: ConfirmButtonProps) {
  const [isAsking, setIsAsking] = useState(false);

  if (!isAsking) {
    return (
      <Button variant={variant} icon={icon} aria-label={accessibleLabel} onClick={() => setIsAsking(true)}>
        {label}
      </Button>
    );
  }

  return (
    <div role="group" aria-label={question} className="flex flex-col gap-2 rounded-2xl bg-ouro-claro p-3">
      <p className="font-bold">{question}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button
          icon={Check}
          onClick={() => {
            setIsAsking(false);
            onConfirm();
          }}
        >
          {confirmLabel}
        </Button>
        <Button variant="secondary" icon={X} onClick={() => setIsAsking(false)}>
          Não
        </Button>
      </div>
    </div>
  );
}
