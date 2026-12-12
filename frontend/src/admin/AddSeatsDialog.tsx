import type { FormEvent } from 'react';
import { fieldErrorsOf, formErrorOf } from '../api/api-error';
import type { EventItem } from '../api/types';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { ErrorMessage } from '../components/ErrorMessage';
import { Field } from '../components/Field';
import { readForm } from '../lib/read-form';
import { useAddSeats } from './admin-queries';

export function AddSeatsDialog({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const addSeats = useAddSeats(event.id);

  const submit = (submitted: FormEvent<HTMLFormElement>) => {
    submitted.preventDefault();
    const { seats } = readForm(submitted.currentTarget);
    addSeats.mutate(Number(seats), { onSuccess: onClose });
  };

  return (
    <Dialog title="Add seats" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <p>
          {event.name} has {event.seatsAvailable} seats available now.
        </p>
        <ErrorMessage error={formErrorOf(addSeats.error)} />
        <Field
          label="Seats to add"
          name="seats"
          type="number"
          min={1}
          required
          errors={fieldErrorsOf(addSeats.error)}
        />
        <div className="flex justify-end gap-3">
          <Button look="secondary" onClick={onClose}>
            Not now
          </Button>
          <Button type="submit" disabled={addSeats.isPending}>
            Add seats
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
