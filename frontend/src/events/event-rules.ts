import type { Category, EventItem } from '../api/types';

export const hasStarted = (event: EventItem, now: number) =>
  new Date(event.startsAt).getTime() <= now;

export const isBookable = (event: EventItem, now: number) =>
  event.seatsAvailable > 0 && !hasStarted(event, now);

interface CategoryStyle {
  label: string;
  /** Background class of the category's ticket stock. */
  stock: string;
}

export const CATEGORY_STYLES: Record<Category, CategoryStyle> = {
  concert: { label: 'Concert', stock: 'bg-concert' },
  conference: { label: 'Conference', stock: 'bg-conference' },
  sports: { label: 'Sports', stock: 'bg-sports' },
  theatre: { label: 'Theatre', stock: 'bg-theatre' },
  comedy: { label: 'Comedy', stock: 'bg-comedy' },
};
