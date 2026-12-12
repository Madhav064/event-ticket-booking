import type { ComponentProps } from 'react';

const STYLES = {
  primary: 'bg-ink text-white hover:bg-ink/85 disabled:bg-ink/25 disabled:text-ink/60',
  secondary: 'border-2 border-ink hover:bg-ink/10 disabled:opacity-40',
  danger: 'bg-alert text-white hover:bg-alert/85 disabled:opacity-40',
};

interface ButtonProps extends ComponentProps<'button'> {
  look?: keyof typeof STYLES;
}

export function Button({
  look = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2 leading-tight font-bold transition-colors disabled:cursor-not-allowed ${STYLES[look]} ${className}`}
      {...props}
    />
  );
}
