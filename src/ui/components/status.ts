import { CircleAlert, CircleCheck, CircleHelp, CircleX, type LucideIcon } from 'lucide-react';
import type { MarginStatus } from '../../domain/calculations';

type StatusStyle = {
  title: string;
  meaning: string;
  icon: LucideIcon;
  className: string;
  ink: string;
};

/** Color is never the only signal: every status has its own icon and words. */
export const STATUS_STYLES: Record<MarginStatus | 'sem-dados', StatusStyle> = {
  verde: {
    title: 'Verde',
    meaning: 'Está sobrando',
    icon: CircleCheck,
    className: 'bg-campo-escuro text-white',
    ink: 'text-campo-escuro',
  },
  amarelo: {
    title: 'Amarelo',
    meaning: 'Sobrando pouco',
    icon: CircleAlert,
    className: 'bg-ouro text-tinta',
    ink: 'text-tinta',
  },
  vermelho: {
    title: 'Vermelho',
    meaning: 'Está faltando',
    icon: CircleX,
    className: 'bg-perigo text-white',
    ink: 'text-perigo',
  },
  'sem-dados': {
    title: 'Sem sinal',
    meaning: 'Faltam gastos anotados',
    icon: CircleHelp,
    className: 'bg-areia text-tinta',
    ink: 'text-tinta/60',
  },
};
