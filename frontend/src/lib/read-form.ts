/** The text inputs of a submitted form, by name. */
export const readForm = (form: HTMLFormElement): Record<string, string | undefined> =>
  Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, String(value)]));
