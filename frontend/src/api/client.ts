import { ApiError } from './api-error';
import type {
  Booking,
  Credentials,
  EventDetails,
  EventItem,
  EventSearch,
  NewEvent,
  Registration,
  Session,
} from './types';

interface ClientOptions {
  token?: string;
  /** Called when the server no longer accepts the token. */
  onSessionEnded: () => void;
}

/** One typed function per backend endpoint. Every failure is an ApiError. */
export function createApiClient({ token, onSessionEnded }: ClientOptions) {
  async function send<Result>(method: string, path: string, body?: object): Promise<Result> {
    const response = await fetch(new URL(`/api${path}`, window.location.origin), {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    }).catch(() => {
      throw new ApiError(0, 'OFFLINE', 'Cannot reach the server. Check your connection and retry.');
    });

    if (response.ok) return response.status === 204 ? (undefined as Result) : response.json();

    const error = await readError(response);
    if (error.code === 'UNAUTHENTICATED') onSessionEnded();
    throw error;
  }

  return {
    login: (credentials: Credentials) => send<Session>('POST', '/auth/login', credentials),
    register: (registration: Registration) => send<Session>('POST', '/auth/register', registration),
    listUpcomingEvents: () => send<EventItem[]>('GET', '/events'),
    searchEvents: (search: EventSearch) =>
      send<EventItem[]>('GET', `/events/search?${new URLSearchParams(search)}`),
    createEvent: (event: NewEvent) => send<EventItem>('POST', '/events', event),
    updateEvent: (eventId: string, details: EventDetails) =>
      send<EventItem>('PUT', `/events/${eventId}`, details),
    deleteEvent: (eventId: string) => send<void>('DELETE', `/events/${eventId}`),
    addSeats: (eventId: string, seats: number) =>
      send<EventItem>('POST', `/events/${eventId}/add-seats`, { seats }),
    bookTickets: (eventId: string, tickets: number) =>
      send<Booking>('POST', `/events/${eventId}/book`, { tickets }),
    listMyBookings: () => send<Booking[]>('GET', '/bookings/me'),
    cancelBooking: (bookingId: string) => send<Booking>('POST', `/bookings/${bookingId}/cancel`),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

async function readError(response: Response): Promise<ApiError> {
  // A proxy or crashed server may answer with something other than our JSON.
  const body = await response.json().catch(() => undefined);
  const {
    code = 'UNKNOWN',
    message = 'Something went wrong. Please try again.',
    details,
  } = body?.error ?? {};
  return new ApiError(response.status, code, message, details);
}
