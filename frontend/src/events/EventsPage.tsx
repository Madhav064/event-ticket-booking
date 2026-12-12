import { useState } from 'react';
import type { EventItem } from '../api/types';
import { EmptyState } from '../components/EmptyState';
import { QueryState } from '../components/QueryState';
import { useNow } from '../lib/use-now';
import { BookingDialog } from './BookingDialog';
import { EventTicket } from './EventTicket';
import { useEvents } from './event-queries';

export function EventsPage() {
  const events = useEvents();
  const now = useNow();
  const [chosen, setChosen] = useState<EventItem>();
  // Prefer the refreshed copy, so the dialog always knows the latest seats.
  const eventToBook = chosen && (events.data?.find(({ id }) => id === chosen.id) ?? chosen);

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Upcoming events</h1>
      <QueryState query={events} empty={<EmptyState title="No upcoming events yet" />}>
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
