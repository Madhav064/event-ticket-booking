import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../auth/auth-context';

export function useEvents() {
  const api = useApi();
  return useQuery({ queryKey: ['events'], queryFn: api.listUpcomingEvents });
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
