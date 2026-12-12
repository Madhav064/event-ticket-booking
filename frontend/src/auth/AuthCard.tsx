import type { ReactNode } from 'react';
import { Ticket } from '../components/Ticket';
import { usePageTitle } from '../lib/use-page-title';

/** The frame around the login and registration forms: a ticket waiting to be filled in. */
export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  usePageTitle(title);

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-4 py-10">
      <p className="mb-6 font-display text-6xl leading-none font-black uppercase sm:text-8xl">
        Matinee
      </p>
      <Ticket
        as="div"
        stock="bg-comedy"
        stub={
          <div className="grid h-full place-items-center">
            <p className="font-display text-4xl leading-none font-black uppercase sm:rotate-180 sm:text-7xl sm:[writing-mode:vertical-rl]">
              Admit one
            </p>
          </div>
        }
      >
        <h1 className="mb-5 text-2xl font-bold">{title}</h1>
        {children}
      </Ticket>
    </main>
  );
}
