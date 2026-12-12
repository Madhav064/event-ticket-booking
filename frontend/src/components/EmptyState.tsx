import type { ReactNode } from 'react';

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-ink/40 px-6 py-14 text-center">
      <p className="font-display text-4xl leading-none font-black uppercase">{title}</p>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
