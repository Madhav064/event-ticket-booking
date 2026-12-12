import { useState } from 'react';
import type { EventItem } from '../api/types';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { QueryState } from '../components/QueryState';
import { useNow } from '../lib/use-now';
import { usePageTitle } from '../lib/use-page-title';
import { AddSeatsDialog } from './AddSeatsDialog';
import { useAllEvents, useDeleteEvent } from './admin-queries';
import { EventFormDialog } from './EventFormDialog';
import { EventTable, type EventAction } from './EventTable';

type OpenDialog = { action: 'add' } | { action: EventAction; event: EventItem };

export function BoxOfficePage() {
  usePageTitle('Box office');
  const events = useAllEvents();
  const now = useNow();
  const [dialog, setDialog] = useState<OpenDialog>();
  const close = () => setDialog(undefined);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Box office</h1>
        <Button onClick={() => setDialog({ action: 'add' })}>Add event</Button>
      </div>
      <QueryState query={events} empty={<EmptyState title="No events yet" />}>
        {(items) => (
          <EventTable
            events={items}
            now={now}
            onAction={(action, event) => setDialog({ action, event })}
          />
        )}
      </QueryState>
      {dialog?.action === 'add' && <EventFormDialog onClose={close} />}
      {dialog?.action === 'edit' && <EventFormDialog event={dialog.event} onClose={close} />}
      {dialog?.action === 'add-seats' && <AddSeatsDialog event={dialog.event} onClose={close} />}
      {dialog?.action === 'delete' && <DeleteDialog event={dialog.event} onClose={close} />}
    </>
  );
}

function DeleteDialog({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const remove = useDeleteEvent(event.id);

  return (
    <ConfirmDialog
      title="Delete this event?"
      confirmLabel="Delete event"
      keepLabel="Keep event"
      isPending={remove.isPending}
      error={remove.error}
      onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })}
      onClose={onClose}
    >
      {event.name} will disappear from the programme. You cannot undo this.
    </ConfirmDialog>
  );
}
