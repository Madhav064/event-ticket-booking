import type { EventItem } from '../api/types';
import { formatDate, formatTime } from '../lib/format';
import { CATEGORY_STYLES } from './event-rules';

interface EventSummaryProps {
  event: EventItem;
  nameId: string;
}

/** What, when and where: the main part of every ticket, whether on sale or booked. */
export function EventSummary({ event, nameId }: EventSummaryProps) {
  return (
    <div className="flex h-full flex-col gap-3">
      <p className="text-sm font-bold">{CATEGORY_STYLES[event.category].label}</p>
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
