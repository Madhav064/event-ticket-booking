const LOCALE = 'en-IN';

const wholeRupees = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const rupeesAndPaise = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'INR' });
const count = new Intl.NumberFormat(LOCALE);
const date = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const time = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: true });

export function formatPrice(rupees: number): string {
  if (rupees === 0) return 'Free';
  return (Number.isInteger(rupees) ? wholeRupees : rupeesAndPaise).format(rupees);
}

export const formatDate = (iso: string) => date.format(new Date(iso));
export const formatTime = (iso: string) => time.format(new Date(iso));

const FEW_SEATS = 10;

export function seatsLabel(seats: number): string {
  if (seats === 0) return 'Sold out';
  if (seats === 1) return 'Last seat';
  return seats <= FEW_SEATS ? `Last ${seats} seats` : `${count.format(seats)} seats left`;
}

export const ticketsLabel = (tickets: number) =>
  tickets === 1 ? '1 ticket' : `${count.format(tickets)} tickets`;
