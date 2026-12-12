import { useMutation, useQuery } from '@tanstack/react-query';
import type { EventItem, NewEvent } from '../api/types';
import { useApi } from '../auth/auth-context';
import { useRefreshTickets } from '../events/event-queries';

export function useAllEvents() {
  const api = useApi();
  return useQuery({ queryKey: ['events', 'all'], queryFn: () => api.searchEvents({}) });
}

/** Adds an event, or saves changes when given the event being edited. */
export function useSaveEvent(event: EventItem | undefined) {
  const api = useApi();
  return useMutation({
    mutationFn: ({ seatsAvailable, ...details }: NewEvent) =>
      event ? api.updateEvent(event.id, details) : api.createEvent({ ...details, seatsAvailable }),
    onSettled: useRefreshTickets(),
  });
}

export function useAddSeats(eventId: string) {
  const api = useApi();
  return useMutation({
    mutationFn: (seats: number) => api.addSeats(eventId, seats),
    onSettled: useRefreshTickets(),
  });
}

export function useDeleteEvent(eventId: string) {
  const api = useApi();
  return useMutation({
    mutationFn: () => api.deleteEvent(eventId),
    onSettled: useRefreshTickets(),
  });
}
