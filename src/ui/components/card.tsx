import type { ReactNode } from 'react';

type CardProps = {
  title?: string;
  children: ReactNode;
};

export function Card({ title, children }: CardProps) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-slate-300 bg-white p-4">
      {title && <h2 className="text-xl font-extrabold">{title}</h2>}
      {children}
    </section>
  );
}
