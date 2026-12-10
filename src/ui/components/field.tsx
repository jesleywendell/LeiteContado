import { useId, type ComponentProps } from 'react';

export const CONTROL_CLASSES = 'min-h-14 w-full rounded-2xl border-2 border-slate-500 bg-white px-4';

type FieldProps = ComponentProps<'input'> & { label: string };

export function Field({ label, className = '', ...props }: FieldProps) {
  const id = useId();

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      <input id={id} className={`${CONTROL_CLASSES} ${className}`} {...props} />
    </div>
  );
}
