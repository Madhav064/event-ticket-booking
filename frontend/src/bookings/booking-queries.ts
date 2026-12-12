import { useMutation, useQuery } from '@tanstack/react-query';
import { useApi } from '../auth/auth-context';
import { useRefreshTickets } from '../events/event-queries';

export function useMyBookings() {
  const api = useApi();
  return useQuery({ queryKey: ['bookings'], queryFn: api.listMyBookings });
}

export function useCancelBooking() {
  const api = useApi();
  return useMutation({ mutationFn: api.cancelBooking, onSettled: useRefreshTickets() });
}
