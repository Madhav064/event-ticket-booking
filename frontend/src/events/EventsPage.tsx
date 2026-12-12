import { useQuery } from '@tanstack/react-query';
import { useApi } from '../auth/auth-context';

export function EventsPage() {
  const api = useApi();
  const events = useQuery({ queryKey: ['events'], queryFn: api.listUpcomingEvents });

  return (
    <ul>
      {events.data?.map((event) => (
        <li key={event.id}>{event.name}</li>
      ))}
    </ul>
  );
}
