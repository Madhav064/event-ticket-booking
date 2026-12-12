import { useState } from 'react';
import { Link } from 'react-router';
import type { Booking } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { QueryState } from '../components/QueryState';
import { ticketsLabel } from '../lib/format';
import { useNow } from '../lib/use-now';
import { usePageTitle } from '../lib/use-page-title';
import { BookedTicket } from './BookedTicket';
import { useCancelBooking, useMyBookings } from './booking-queries';

export function BookingsPage() {
  usePageTitle('My bookings');
  const bookings = useMyBookings();
  const now = useNow();
  const [toCancel, setToCancel] = useState<Booking>();

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">My bookings</h1>
      <QueryState
        query={bookings}
        empty={
          <EmptyState title="No bookings yet">
            <Link to="/" className="font-bold underline">
              Find an event
            </Link>
          </EmptyState>
        }
      >
        {(items) => (
          <div className="grid gap-5">
            {items.map((booking) => (
              <BookedTicket
                key={booking.id}
                booking={booking}
                now={now}
                onCancel={() => setToCancel(booking)}
              />
            ))}
          </div>
        )}
      </QueryState>
      {toCancel && <CancelDialog booking={toCancel} onClose={() => setToCancel(undefined)} />}
    </>
  );
}

function CancelDialog({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const cancel = useCancelBooking();

  return (
    <ConfirmDialog
      title="Cancel this booking?"
      confirmLabel="Cancel booking"
      keepLabel="Keep booking"
      isPending={cancel.isPending}
      error={cancel.error}
      onConfirm={() => cancel.mutate(booking.id, { onSuccess: onClose })}
      onClose={onClose}
    >
      Your {ticketsLabel(booking.tickets)} for {booking.event.name} will go back on sale. You cannot
      undo this.
    </ConfirmDialog>
  );
}
