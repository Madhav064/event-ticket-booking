import type { FormEvent } from 'react';
import { fieldErrorsOf, formErrorOf } from '../api/api-error';
import { CATEGORIES, type Category, type EventItem } from '../api/types';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { ErrorMessage } from '../components/ErrorMessage';
import { Field, inputStyle } from '../components/Field';
import { CATEGORY_STYLES } from '../events/event-rules';
import { fromLocalInput, toLocalInput } from '../lib/local-date-time';
import { readForm } from '../lib/read-form';
import { useSaveEvent } from './admin-queries';

interface EventFormDialogProps {
  /** The event to edit, or undefined to add a new one. */
  event?: EventItem;
  onClose: () => void;
}

export function EventFormDialog({ event, onClose }: EventFormDialogProps) {
  const save = useSaveEvent(event);
  const currentStart = event && toLocalInput(event.startsAt);
  const errors = fieldErrorsOf(save.error);

  const submit = (submitted: FormEvent<HTMLFormElement>) => {
    submitted.preventDefault();
    const { code, name, venue, category, startsAt, price, seatsAvailable } = readForm(
      submitted.currentTarget,
    );
    save.mutate(
      {
        code: code!,
        name: name!,
        venue: venue!,
        category: category as Category,
        // The input drops seconds, so an untouched date is sent back exactly as it was.
        startsAt: startsAt === currentStart ? event!.startsAt : fromLocalInput(startsAt!),
        price: Number(price),
        seatsAvailable: Number(seatsAvailable),
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Dialog title={event ? 'Edit event' : 'Add an event'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="empty:hidden sm:col-span-2">
          <ErrorMessage error={formErrorOf(save.error)} />
        </div>
        <Field
          label="Event code"
          name="code"
          defaultValue={event?.code}
          maxLength={20}
          className="[&_input]:font-mono [&_input]:uppercase"
          required
          errors={errors}
        />
        <div>
          <label htmlFor="category" className="mb-1 block text-sm font-bold">
            Category
          </label>
          <select
            id="category"
            name="category"
            defaultValue={event?.category}
            className={inputStyle}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_STYLES[category].label}
              </option>
            ))}
          </select>
        </div>
        <Field
          label="Name"
          name="name"
          defaultValue={event?.name}
          maxLength={150}
          className="sm:col-span-2"
          required
          errors={errors}
        />
        <Field
          label="Venue"
          name="venue"
          defaultValue={event?.venue}
          maxLength={150}
          className="sm:col-span-2"
          required
          errors={errors}
        />
        <Field
          label="Date and time"
          name="startsAt"
          type="datetime-local"
          defaultValue={currentStart}
          required
          errors={errors}
        />
        <Field
          label="Ticket price (₹)"
          name="price"
          type="number"
          min={0}
          step="0.01"
          defaultValue={event?.price}
          required
          errors={errors}
        />
        {!event && (
          <Field
            label="Seats"
            name="seatsAvailable"
            type="number"
            min={0}
            required
            errors={errors}
          />
        )}
        <div className="flex justify-end gap-3 sm:col-span-2">
          <Button look="secondary" onClick={onClose}>
            Not now
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {event ? 'Save changes' : 'Add event'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
