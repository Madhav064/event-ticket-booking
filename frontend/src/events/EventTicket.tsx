import { useId } from 'react';
import type { EventItem } from '../api/types';
import { Button } from '../components/Button';
import { Ticket } from '../components/Ticket';
import { formatPrice, seatsLabel } from '../lib/format';
import { EventSummary } from './EventSummary';
import { CATEGORY_STYLES, hasStarted, isBookable } from './event-rules';

interface EventTicketProps {
  event: EventItem;
  now: number;
  onBook: () => void;
}

export function EventTicket({ event, now, onBook }: EventTicketProps) {
  const nameId = useId();
  const { stock } = CATEGORY_STYLES[event.category];
  const bookable = isBookable(event, now);

  return (
    <Ticket
      stock={bookable ? stock : 'bg-void'}
      labelledBy={nameId}
      stub={
        <div className="flex h-full items-end justify-between gap-4 sm:flex-col sm:items-stretch">
          <div>
            <p className="font-mono text-xs">{event.code}</p>
            <p className="mt-2 font-display text-4xl leading-none font-black">
              {formatPrice(event.price)}
            </p>
            <p className="mt-1 text-sm font-bold">
              {hasStarted(event, now) ? 'Already started' : seatsLabel(event.seatsAvailable)}
            </p>
          </div>
          <Button
            onClick={onBook}
            disabled={!bookable}
            aria-label={`Book ${event.name}`}
            className="min-w-28"
          >
            Book
          </Button>
        </div>
      }
    >
      <EventSummary event={event} nameId={nameId} />
    </Ticket>
  );
}
