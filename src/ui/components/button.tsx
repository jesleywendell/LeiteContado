import type { ComponentProps } from 'react';
import { buttonClasses, type ButtonVariant } from './button-classes';
import type { Icon } from './pictograms';

type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  icon?: Icon;
};

export function Button({ variant = 'primary', icon: ButtonIcon, className = '', children, ...props }: ButtonProps) {
  return (
    <button type="button" className={`${buttonClasses(variant)} ${className}`} {...props}>
      {ButtonIcon && <ButtonIcon aria-hidden className="size-6 shrink-0" />}
      {children}
    </button>
  );
}
