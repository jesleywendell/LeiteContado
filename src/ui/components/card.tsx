import type { ReactNode } from 'react';

const TONE_CLASSES = {
  areia: 'bg-areia',
  pessego: 'bg-pessego',
  manteiga: 'bg-manteiga',
  folha: 'bg-campo-claro',
} as const;

type CardProps = {
  title?: string;
  tone?: keyof typeof TONE_CLASSES;
  children: ReactNode;
};

export function Card({ title, tone = 'areia', children }: CardProps) {
  return (
    <section className={`flex flex-col gap-3 rounded-[1.75rem] p-5 ${TONE_CLASSES[tone]}`}>
      {title && <h2 className="titulo text-2xl">{title}</h2>}
      {children}
    </section>
  );
}
