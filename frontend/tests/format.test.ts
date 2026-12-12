import { describe, expect, it } from 'vitest';
import { formatDate, formatPrice, formatTime, seatsLabel, ticketsLabel } from '../src/lib/format';

describe('formatting', () => {
  it('shows rupees with paise only when there are any', () => {
    expect(formatPrice(1499)).toBe('₹1,499');
    expect(formatPrice(899.5)).toBe('₹899.50');
    expect(formatPrice(125000)).toBe('₹1,25,000');
  });

  it('calls a price of zero free', () => {
    expect(formatPrice(0)).toBe('Free');
  });

  it("shows dates and times in the visitor's own time zone", () => {
    // Runtimes disagree on the comma before the year.
    expect(formatDate('2030-07-01T14:00:00.000Z')).toMatch(/^Mon, 1 Jul,? 2030$/);
    expect(formatTime('2030-07-01T14:00:00.000Z')).toBe('7:30 pm');
  });

  it.each([
    [0, 'Sold out'],
    [1, 'Last seat'],
    [8, 'Last 8 seats'],
    [1200, '1,200 seats left'],
  ])('describes %i seats', (seats, label) => {
    expect(seatsLabel(seats)).toBe(label);
  });

  it('counts tickets in words', () => {
    expect(ticketsLabel(1)).toBe('1 ticket');
    expect(ticketsLabel(3)).toBe('3 tickets');
  });
});
