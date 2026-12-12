import type { ReactNode } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { ErrorMessage } from './ErrorMessage';

interface ConfirmDialogProps {
  title: string;
  /** What will happen if the user goes ahead. */
  children: ReactNode;
  confirmLabel: string;
  keepLabel: string;
  isPending: boolean;
  error: Error | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before doing something that cannot be undone. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  return (
    <Dialog title={props.title} onClose={props.onClose}>
      <div className="grid gap-5">
        <p>{props.children}</p>
        <ErrorMessage error={props.error} />
        <div className="flex flex-wrap justify-end gap-3">
          <Button look="secondary" onClick={props.onClose}>
            {props.keepLabel}
          </Button>
          <Button look="danger" onClick={props.onConfirm} disabled={props.isPending}>
            {props.confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
