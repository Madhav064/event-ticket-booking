import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import type { EventItem } from '../api/types';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { ErrorMessage } from '../components/ErrorMessage';
import { inputStyle } from '../components/Field';
import { formatDate, formatPrice, formatTime, ticketsLabel } from '../lib/format';
import { useBookTickets } from './event-queries';

interface BookingDialogProps {
  event: EventItem;
  onClose: () => void;
}

export function BookingDialog({ event, onClose }: BookingDialogProps) {
  const booking = useBookTickets(event.id);

  return (
    <Dialog title={event.name} onClose={onClose}>
      {booking.data ? (
        <div className="grid gap-5">
          <div role="status">
            <p className="text-lg font-bold">Booked. Enjoy the show!</p>
            <p>
              {ticketsLabel(booking.data.tickets)}, {describeTotal(booking.data.totalPrice)}.
            </p>
          </div>
          <div className="flex items-center justify-between gap-3">
            <Link to="/bookings" className="inline-flex min-h-11 items-center font-bold underline">
              See my bookings
            </Link>
            <Button onClick={onClose} className="min-w-28">
              Done
            </Button>
          </div>
        </div>
      ) : (
        <TicketCountForm
          event={event}
          error={booking.error}
          isBooking={booking.isPending}
          onSubmit={booking.mutate}
          onCancel={onClose}
        />
      )}
    </Dialog>
  );
}

interface TicketCountFormProps {
  event: EventItem;
  error: Error | null;
  isBooking: boolean;
  onSubmit: (tickets: number) => void;
  onCancel: () => void;
}

function TicketCountForm({ event, error, isBooking, onSubmit, onCancel }: TicketCountFormProps) {
  // Kept as typed, so the input can be empty while someone replaces the number.
  const [typed, setTyped] = useState('1');
  const tickets = Number(typed);
  const most = event.seatsAvailable;
  const isValid = Number.isInteger(tickets) && tickets >= 1 && tickets <= most;

  const submit = (submitted: FormEvent) => {
    submitted.preventDefault();
    if (isValid) onSubmit(tickets);
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <p>
        {formatDate(event.startsAt)}, {formatTime(event.startsAt)}
        <br />
        {event.venue}
      </p>
      <ErrorMessage error={error} />
      <div>
        <label htmlFor="tickets" className="mb-1 block text-sm font-bold">
          Tickets
        </label>
        <div className="flex gap-2">
          <Button
            look="secondary"
            aria-label="One fewer"
            disabled={tickets <= 1}
            onClick={() => setTyped(String(tickets - 1))}
          >
            −
          </Button>
          <input
            id="tickets"
            type="number"
            inputMode="numeric"
            min={1}
            max={most}
            value={typed}
            onChange={(change) => setTyped(change.target.value)}
            aria-invalid={!isValid}
            aria-describedby="tickets-note"
            className={`${inputStyle} text-center font-bold`}
          />
          <Button
            look="secondary"
            aria-label="One more"
            disabled={tickets >= most}
            onClick={() => setTyped(String(tickets + 1))}
          >
            +
          </Button>
        </div>
        <p id="tickets-note" className={`mt-1 text-sm ${isValid ? '' : 'font-bold text-alert'}`}>
          {isValid ? `${formatPrice(event.price)} each` : describeLimit(most)}
        </p>
      </div>
      <p className="flex items-baseline justify-between border-t-2 border-dashed border-ink/40 pt-4">
        <span className="font-bold">Total</span>
        <output htmlFor="tickets" className="font-display text-5xl leading-none font-black">
          {isValid ? formatPrice(tickets * event.price) : '–'}
        </output>
      </p>
      <div className="flex gap-3">
        <Button look="secondary" onClick={onCancel}>
          Not now
        </Button>
        <Button type="submit" disabled={!isValid || isBooking} className="flex-1">
          {isValid ? `Book ${ticketsLabel(tickets)}` : 'Book'}
        </Button>
      </div>
    </form>
  );
}

function describeLimit(most: number): string {
  if (most === 0) return 'This event is sold out';
  return most === 1 ? 'Only 1 ticket is left' : `Choose a whole number from 1 to ${most}`;
}

const describeTotal = (total: number) =>
  total === 0 ? 'free of charge' : `${formatPrice(total)} in total`;
