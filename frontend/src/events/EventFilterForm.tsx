import { useState } from 'react';
import { CATEGORIES } from '../api/types';
import { Field } from '../components/Field';
import type { EventFilters } from './event-filters';
import { CATEGORY_STYLES } from './event-rules';

interface EventFilterFormProps {
  filters: EventFilters;
  onChange: (change: Partial<EventFilters>) => void;
}

const ALL = { value: '', label: 'All', stock: 'bg-white' };
const CATEGORY_CHOICES = [
  ALL,
  ...CATEGORIES.map((category) => ({ value: category, ...CATEGORY_STYLES[category] })),
];

export function EventFilterForm({ filters, onChange }: EventFilterFormProps) {
  const { venue, fromDate, toDate, minPrice, maxPrice, past } = filters;
  // Open at first when a shared link uses these filters; after that the user decides.
  const [isOpen, setIsOpen] = useState(() =>
    [venue, fromDate, toDate, minPrice, maxPrice, past].some(Boolean),
  );

  /** Connects an input to the filter of the same name. */
  const bind = (name: keyof EventFilters) => ({
    name,
    value: filters[name],
    onChange: (event: { target: { value: string } }) => onChange({ [name]: event.target.value }),
  });

  return (
    <form role="search" onSubmit={(event) => event.preventDefault()} className="mb-8 grid gap-4">
      <Field label="Event name" type="search" {...bind('name')} />

      <fieldset>
        <legend className="mb-1 text-sm font-bold">Category</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_CHOICES.map(({ value, label, stock }) => (
            <label
              key={label}
              className={`flex min-h-11 cursor-pointer items-center rounded-md border-2 border-transparent px-4 font-bold has-checked:border-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${stock}`}
            >
              <input
                type="radio"
                name="category"
                className="sr-only"
                checked={filters.category === value}
                onChange={() => onChange({ category: value })}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <details open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold underline">
          More filters
        </summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label="Venue"
            type="search"
            className="sm:col-span-2 lg:col-span-4"
            {...bind('venue')}
          />
          <Field label="From date" type="date" max={toDate || undefined} {...bind('fromDate')} />
          <Field label="To date" type="date" min={fromDate || undefined} {...bind('toDate')} />
          <Field label="Lowest price" type="number" min={0} {...bind('minPrice')} />
          <Field label="Highest price" type="number" min={0} {...bind('maxPrice')} />
          <label className="flex min-h-11 items-center gap-2 font-bold sm:col-span-2">
            <input
              type="checkbox"
              className="size-5 accent-ink"
              checked={past !== ''}
              onChange={(event) => onChange({ past: event.target.checked ? 'yes' : '' })}
            />
            Include past events
          </label>
        </div>
      </details>
    </form>
  );
}
