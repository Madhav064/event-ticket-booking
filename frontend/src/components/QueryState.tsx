import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';

interface QueryStateProps<Item> {
  query: UseQueryResult<Item[]>;
  /** Shown when the list loaded but has nothing in it. */
  empty: ReactNode;
  children: (items: Item[]) => ReactNode;
}

/** Handles the loading, failed and empty states that every list on the site shares. */
export function QueryState<Item>({ query, empty, children }: QueryStateProps<Item>) {
  if (query.data) return query.data.length > 0 ? children(query.data) : empty;

  if (query.isError) {
    return (
      <div className="grid justify-items-start gap-4">
        <ErrorMessage error={query.error} />
        <Button onClick={() => void query.refetch()}>Try again</Button>
      </div>
    );
  }

  return (
    <div role="status" className="grid gap-5 motion-safe:animate-pulse">
      <span className="sr-only">Loading</span>
      {[1, 2, 3].map((row) => (
        <div key={row} className="h-40 rounded-lg bg-void" />
      ))}
    </div>
  );
}
