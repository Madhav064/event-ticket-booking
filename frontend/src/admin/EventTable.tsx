import type { EventItem } from '../api/types';
import { CATEGORY_STYLES, hasStarted } from '../events/event-rules';
import { formatDate, formatPrice, formatTime } from '../lib/format';

const ACTIONS = [
  { action: 'edit', label: 'Edit', describe: (name: string) => `Edit ${name}` },
  { action: 'add-seats', label: 'Add seats', describe: (name: string) => `Add seats to ${name}` },
  { action: 'delete', label: 'Delete', describe: (name: string) => `Delete ${name}` },
] as const;

export type EventAction = (typeof ACTIONS)[number]['action'];

interface EventTableProps {
  events: EventItem[];
  now: number;
  onAction: (action: EventAction, event: EventItem) => void;
}

export function EventTable({ events, now, onAction }: EventTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg bg-white">
      <table className="w-full min-w-3xl text-left">
        <thead className="bg-ink text-sm text-white">
          <tr>
            <th className="px-4 py-3">Event</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3 text-right">Price</th>
            <th className="px-4 py-3 text-right">Seats left</th>
            <th className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/15">
          {events.map((event) => (
            <tr key={event.id}>
              <td className="px-4 py-3">
                <p className="font-bold">{event.name}</p>
                <p className="mt-1 flex items-center gap-2 text-sm">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-xs ${CATEGORY_STYLES[event.category].stock}`}
                  >
                    {event.code}
                  </span>
                  {event.venue}
                </p>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {formatDate(event.startsAt)}
                <br />
                {hasStarted(event, now) ? (
                  <span className="font-bold">Past</span>
                ) : (
                  formatTime(event.startsAt)
                )}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">{formatPrice(event.price)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{event.seatsAvailable}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-4">
                  {ACTIONS.map(({ action, label, describe }) => (
                    <button
                      key={action}
                      type="button"
                      aria-label={describe(event.name)}
                      onClick={() => onAction(action, event)}
                      className={`min-h-11 font-bold whitespace-nowrap underline ${action === 'delete' ? 'text-alert' : ''}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
