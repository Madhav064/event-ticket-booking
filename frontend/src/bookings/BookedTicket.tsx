import { useId } from 'react';
import type { Booking } from '../api/types';
import { Button } from '../components/Button';
import { Ticket } from '../components/Ticket';
import { EventSummary } from '../events/EventSummary';
import { CATEGORY_STYLES, hasStarted } from '../events/event-rules';
import { formatDate, formatPrice, ticketsLabel } from '../lib/format';

interface BookedTicketProps {
  booking: Booking;
  now: number;
  onCancel: () => void;
}

export function BookedTicket({ booking, now, onCancel }: BookedTicketProps) {
  const nameId = useId();
  const { event, status, tickets, totalPrice, bookedAt } = booking;
  const isCancelled = status === 'cancelled';
  const canCancel = !isCancelled && !hasStarted(event, now);

  return (
    <Ticket
      stock={canCancel ? CATEGORY_STYLES[event.category].stock : 'bg-void'}
      labelledBy={nameId}
      stub={
        <div className="flex h-full items-end justify-between gap-4 sm:flex-col sm:items-stretch">
          <div>
            <p className="font-mono text-xs">{event.code}</p>
            <p className="mt-2 font-display text-4xl leading-none font-black">
              {ticketsLabel(tickets)}
            </p>
            <p className="mt-1 text-sm font-bold">{formatPrice(totalPrice)}</p>
            <p className="text-sm">Booked {formatDate(bookedAt)}</p>
          </div>
          {isCancelled && (
            <p className="-rotate-6 rounded-md border-4 border-alert px-2 py-1 text-center font-display text-2xl leading-none font-black text-alert uppercase">
              Cancelled
            </p>
          )}
          {canCancel && (
            <Button
              look="secondary"
              onClick={onCancel}
              aria-label={`Cancel booking for ${event.name}`}
            >
              Cancel
            </Button>
          )}
        </div>
      }
    >
      <EventSummary event={event} nameId={nameId} />
    </Ticket>
  );
}
