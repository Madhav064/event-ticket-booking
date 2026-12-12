import { useId, type ComponentProps } from 'react';
import type { FieldErrors } from '../api/api-error';

export const inputStyle =
  'min-h-11 w-full rounded-md border-2 border-ink/60 bg-white px-3 py-2 focus:border-ink aria-invalid:border-alert';

interface FieldProps extends ComponentProps<'input'> {
  label: string;
  name: string;
  hint?: string;
  errors?: FieldErrors;
}

/** A labelled input that shows the server's complaint about it, if there is one. */
export function Field({ label, name, hint, errors, className = '', ...props }: FieldProps) {
  const id = useId();
  const error = errors?.[name]?.[0];
  const note = error ?? hint;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        name={name}
        className={inputStyle}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && (
        <p
          id={`${id}-note`}
          className={`mt-1 text-sm ${error ? 'font-bold text-alert' : 'text-ink/75'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
