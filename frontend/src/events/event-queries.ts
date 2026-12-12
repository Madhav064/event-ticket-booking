import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../auth/auth-context';
import { hasFilters, toSearch, type EventFilters } from './event-filters';

export function useEvents(filters: EventFilters) {
  const api = useApi();
  return useQuery({
    queryKey: ['events', filters],
    queryFn: () =>
      hasFilters(filters)
        ? api.searchEvents(toSearch(filters, new Date()))
        : api.listUpcomingEvents(),
    // Keep the old results on screen while the next ones load.
    placeholderData: keepPreviousData,
  });
}

/**
 * Re-reads events and bookings. Runs after failures too, because a refusal
 * such as "only 1 seat is left" means the page is showing old numbers.
 */
export function useRefreshTickets() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['events'] });
    void queryClient.invalidateQueries({ queryKey: ['bookings'] });
  };
}

export function useBookTickets(eventId: string) {
  const api = useApi();
  return useMutation({
    mutationFn: (tickets: number) => api.bookTickets(eventId, tickets),
    onSettled: useRefreshTickets(),
  });
}
