import { useState } from 'react';
import { useSearchParams } from 'react-router';
import type { EventItem } from '../api/types';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { QueryState } from '../components/QueryState';
import { useDebounced } from '../lib/use-debounced';
import { useNow } from '../lib/use-now';
import { usePageTitle } from '../lib/use-page-title';
import { BookingDialog } from './BookingDialog';
import { EventFilterForm } from './EventFilterForm';
import { EventTicket } from './EventTicket';
import { hasFilters, readFilters, writeFilters, type EventFilters } from './event-filters';
import { useEvents } from './event-queries';

const TYPING_PAUSE = 300;

export function EventsPage() {
  usePageTitle('Events');
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const settledParams = useDebounced(params.toString(), TYPING_PAUSE);
  const events = useEvents(readFilters(new URLSearchParams(settledParams)));

  const now = useNow();
  const [chosen, setChosen] = useState<EventItem>();
  // Prefer the refreshed copy, so the dialog always knows the latest seats.
  const eventToBook = chosen && (events.data?.find(({ id }) => id === chosen.id) ?? chosen);

  const changeFilters = (change: Partial<EventFilters>) =>
    setParams(writeFilters({ ...filters, ...change }), { replace: true });

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Find something to see</h1>
      <EventFilterForm filters={filters} onChange={changeFilters} />
      <QueryState
        query={events}
        empty={
          hasFilters(filters) ? (
            <EmptyState title="No events match">
              <Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button>
            </EmptyState>
          ) : (
            <EmptyState title="No upcoming events yet" />
          )
        }
      >
        {(items) => (
          <div className="grid gap-5">
            {items.map((event) => (
              <EventTicket key={event.id} event={event} now={now} onBook={() => setChosen(event)} />
            ))}
          </div>
        )}
      </QueryState>
      {eventToBook && <BookingDialog event={eventToBook} onClose={() => setChosen(undefined)} />}
    </>
  );
}
