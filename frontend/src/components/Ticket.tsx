import type { ReactNode } from 'react';

interface TicketProps {
  /** Tailwind background class for the paper. */
  stock: string;
  stub: ReactNode;
  children: ReactNode;
  as?: 'article' | 'div';
  labelledBy?: string;
}

/** A printed ticket: a body and a tear-off stub, joined at a perforated line. */
export function Ticket({
  stock,
  stub,
  children,
  as: Element = 'article',
  labelledBy,
}: TicketProps) {
  return (
    <Element aria-labelledby={labelledBy} className="ticket">
      <div className={`ticket-body ${stock}`}>{children}</div>
      <div className={`ticket-stub ${stock}`}>{stub}</div>
    </Element>
  );
}
