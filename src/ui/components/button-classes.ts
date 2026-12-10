export type ButtonVariant = 'primary' | 'success' | 'secondary' | 'danger';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-tinta text-white border-tinta',
  success: 'bg-campo-escuro text-white border-campo-escuro',
  secondary: 'bg-white text-tinta border-tinta/20',
  danger: 'bg-white text-perigo border-perigo/30',
};

/** Shared by buttons and by links that must look like one. */
export function buttonClasses(variant: ButtonVariant): string {
  return `flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-full border-2 px-4 py-2 text-center font-extrabold active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT_CLASSES[variant]}`;
}
