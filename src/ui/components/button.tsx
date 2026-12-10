import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

type ButtonVariant = 'primary' | 'success' | 'secondary' | 'danger';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-leite text-white border-leite active:bg-leite-escuro',
  success: 'bg-campo-escuro text-white border-campo-escuro active:opacity-90',
  secondary: 'bg-white text-leite border-leite active:bg-leite-claro',
  danger: 'bg-white text-perigo border-perigo active:bg-perigo-claro',
};

type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  icon?: LucideIcon;
};

export function Button({ variant = 'primary', icon: Icon, className = '', children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-4 py-2 text-center font-bold disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon aria-hidden className="size-6 shrink-0" />}
      {children}
    </button>
  );
}
