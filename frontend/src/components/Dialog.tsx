import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A modal built on the native <dialog>, which brings the focus trap, Escape to
 * close and returning focus. It is open for as long as it is rendered.
 */
export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // StrictMode closes and reopens on mount; only a real close counts.
      onClose={(event) => !event.currentTarget.open && onClose()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-lg bg-white p-6 text-ink backdrop:bg-ink/70"
    >
      <h2 id={titleId} className="mb-4 font-display text-4xl leading-none font-black uppercase">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
