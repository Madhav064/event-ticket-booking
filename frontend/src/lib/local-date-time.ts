const MINUTE = 60_000;

/** Converts ISO 8601 to what a datetime-local input expects, e.g. 2030-07-01T19:30. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * MINUTE);
  return shifted.toISOString().slice(0, 16);
}

/** The reverse: a local date and time without a zone becomes an exact moment. */
export const fromLocalInput = (value: string): string => new Date(value).toISOString();
