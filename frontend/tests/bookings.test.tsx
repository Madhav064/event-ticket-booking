import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Booking } from '../src/api/types';
import { daysFromNow, makeBooking, makeEvent, userSession } from './support/fixtures';
import { renderApp } from './support/render-app';
import { server } from './support/server';

const showBookings = (...bookings: Booking[]) =>
  server.use(http.get('/api/bookings/me', () => HttpResponse.json(bookings)));
const ticket = async (name = 'Monsoon Static') =>
  within(await screen.findByRole('article', { name }));

describe('my bookings', () => {
  it('can be reached from the menu', async () => {
    server.use(http.get('/api/events', () => HttpResponse.json([])));
    showBookings(makeBooking());
    const user = renderApp('/', userSession);

    await user.click(await screen.findByRole('link', { name: 'My bookings' }));

    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeVisible();
  });

  it('shows what was booked, for how much and when', async () => {
    showBookings(makeBooking({ bookedAt: '2090-06-01T12:00:00.000Z' }));
    renderApp('/bookings', userSession);

    const booking = await ticket();
    expect(booking.getByText('2 tickets')).toBeVisible();
    expect(booking.getByText('₹2,998')).toBeVisible();
    expect(booking.getByText('Siri Fort Auditorium, Delhi')).toBeVisible();
    expect(booking.getByText(/Booked Thu, 1 Jun,? 2090/)).toBeVisible();
  });

  it('cancels a booking after asking for confirmation', async () => {
    showBookings(makeBooking());
    server.use(
      http.post('/api/bookings/booking-1/cancel', () => {
        const cancelled = makeBooking({ status: 'cancelled' });
        showBookings(cancelled);
        return HttpResponse.json(cancelled);
      }),
    );
    const user = renderApp('/bookings', userSession);

    await user.click(
      (await ticket()).getByRole('button', { name: 'Cancel booking for Monsoon Static' }),
    );
    const dialog = within(screen.getByRole('dialog', { name: 'Cancel this booking?' }));
    expect(dialog.getByText(/2 tickets for Monsoon Static/)).toBeVisible();
    await user.click(dialog.getByRole('button', { name: 'Cancel booking' }));

    expect(await (await ticket()).findByText('Cancelled')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect((await ticket()).queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps the booking when the user changes their mind', async () => {
    showBookings(makeBooking());
    const user = renderApp('/bookings', userSession);

    await user.click((await ticket()).getByRole('button'));
    await user.click(screen.getByRole('button', { name: 'Keep booking' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect((await ticket()).getByRole('button')).toBeEnabled();
  });

  it('explains why a booking could not be cancelled', async () => {
    showBookings(makeBooking());
    const error = { code: 'EVENT_STARTED', message: 'This event has already started' };
    server.use(
      http.post('/api/bookings/booking-1/cancel', () =>
        HttpResponse.json({ error }, { status: 409 }),
      ),
    );
    const user = renderApp('/bookings', userSession);

    await user.click((await ticket()).getByRole('button'));
    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has already started');
  });

  it('offers no cancellation once the event has started', async () => {
    showBookings(makeBooking({ event: makeEvent({ startsAt: daysFromNow(-1) }) }));
    renderApp('/bookings', userSession);

    expect((await ticket()).queryByRole('button')).not.toBeInTheDocument();
  });

  it('points newcomers to the events', async () => {
    showBookings();
    renderApp('/bookings', userSession);

    expect(await screen.findByText('No bookings yet')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Find an event' })).toHaveAttribute('href', '/');
  });
});
