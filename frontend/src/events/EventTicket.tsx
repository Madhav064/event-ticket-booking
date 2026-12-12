import { useId } from 'react';
import type { EventItem } from '../api/types';
import { Button } from '../components/Button';
import { Ticket } from '../components/Ticket';
import { formatDate, formatPrice, formatTime, seatsLabel } from '../lib/format';
import { CATEGORY_STYLES, hasStarted, isBookable } from './event-rules';

interface EventTicketProps {
  event: EventItem;
  now: number;
  onBook: () => void;
}

export function EventTicket({ event, now, onBook }: EventTicketProps) {
  const nameId = useId();
  const { label, stock } = CATEGORY_STYLES[event.category];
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
      <EventSummary event={event} label={label} nameId={nameId} />
    </Ticket>
  );
}

interface EventSummaryProps {
  event: EventItem;
  label: string;
  nameId: string;
}

/** The main part of a ticket. Booked tickets show it too. */
export function EventSummary({ event, label, nameId }: EventSummaryProps) {
  return (
    <div className="flex h-full flex-col gap-3">
      <p className="text-sm font-bold">{label}</p>
      <h2
        id={nameId}
        className="font-display text-4xl leading-[0.95] font-black text-balance uppercase sm:text-6xl"
      >
        {event.name}
      </h2>
      <div className="mt-auto">
        <p className="font-bold">
          <time dateTime={event.startsAt}>
            <span>{formatDate(event.startsAt)}</span>, <span>{formatTime(event.startsAt)}</span>
          </time>
        </p>
        <p>{event.venue}</p>
      </div>
    </div>
  );
}
