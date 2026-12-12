import type { EventSearch } from '../api/types';

/** The state of the filter form, exactly as its inputs hold it. */
export interface EventFilters {
  name: string;
  venue: string;
  category: string;
  /** Calendar days such as 2030-07-01, in the visitor's time zone. */
  fromDate: string;
  toDate: string;
  minPrice: string;
  maxPrice: string;
  /** "yes" or empty */
  past: string;
}

const FILTER_NAMES = [
  'name',
  'venue',
  'category',
  'fromDate',
  'toDate',
  'minPrice',
  'maxPrice',
  'past',
] as const satisfies (keyof EventFilters)[];

/** Filters live in the page's URL, so a search can be shared and survives the back button. */
export const readFilters = (params: URLSearchParams): EventFilters =>
  Object.fromEntries(FILTER_NAMES.map((name) => [name, params.get(name) ?? ''])) as Record<
    keyof EventFilters,
    string
  >;

export const writeFilters = (filters: EventFilters): URLSearchParams =>
  new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ''));

export const hasFilters = (filters: EventFilters): boolean =>
  Object.values(filters).some((value) => value !== '');

/** Translates the form into the search endpoint's parameters. */
export function toSearch(filters: EventFilters, now: Date): EventSearch {
  const { name, venue, category, fromDate, toDate, minPrice, maxPrice, past } = filters;
  // The endpoint also finds past events, so leave them out unless asked for.
  const earliest = past ? '' : now.toISOString();
  const search = {
    name: name.trim(),
    venue: venue.trim(),
    category,
    from: fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : earliest,
    to: toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : '',
    minPrice,
    maxPrice,
  };
  return Object.fromEntries(Object.entries(search).filter(([, value]) => value !== ''));
}
