import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import type { ReactNode } from 'react';

const TONES = {
  error: { className: 'bg-perigo-claro text-perigo', icon: CircleAlert, role: 'alert' },
  success: { className: 'bg-campo-claro text-campo-escuro', icon: CircleCheck, role: 'status' },
  info: { className: 'bg-leite-claro text-tinta', icon: Info, role: 'note' },
} as const;

type NoticeProps = {
  tone: keyof typeof TONES;
  children: ReactNode;
};

export function Notice({ tone, children }: NoticeProps) {
  const { className, icon: Icon, role } = TONES[tone];

  return (
    <div role={role} className={`flex gap-3 rounded-2xl p-4 font-semibold ${className}`}>
      <Icon aria-hidden className="mt-1 size-6 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
