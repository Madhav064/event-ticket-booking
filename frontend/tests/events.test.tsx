import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { EventItem } from '../src/api/types';
import { daysFromNow, makeBooking, makeEvent, userSession } from './support/fixtures';
import { renderApp } from './support/render-app';
import { server } from './support/server';

const showEvents = (...events: EventItem[]) =>
  server.use(http.get('/api/events', () => HttpResponse.json(events)));
const ticket = (name: string) => screen.findByRole('article', { name });

describe('the events page', () => {
  it('shows what someone needs to choose an event', async () => {
    showEvents(makeEvent({ startsAt: '2090-07-01T14:00:00.000Z' }));
    renderApp('/', userSession);

    const event = within(await ticket('Monsoon Static'));
    expect(event.getByText('Siri Fort Auditorium, Delhi')).toBeVisible();
    expect(event.getByText('Concert')).toBeVisible();
    expect(event.getByText(/Sat, 1 Jul,? 2090/)).toBeVisible();
    expect(event.getByText('7:30 pm')).toBeVisible();
    expect(event.getByText('₹1,499')).toBeVisible();
    expect(event.getByText('180 seats left')).toBeVisible();
    expect(event.getByText('CONC-11')).toBeVisible();
    expect(event.getByRole('button', { name: 'Book Monsoon Static' })).toBeEnabled();
  });

  it('disables booking for a sold out event', async () => {
    showEvents(makeEvent({ seatsAvailable: 0 }));
    renderApp('/', userSession);

    const event = within(await ticket('Monsoon Static'));
    expect(event.getByRole('button')).toBeDisabled();
    expect(event.getByText('Sold out')).toBeVisible();
  });

  it('disables booking for an event that has started', async () => {
    showEvents(makeEvent({ startsAt: daysFromNow(-1) }));
    renderApp('/', userSession);

    const event = within(await ticket('Monsoon Static'));
    expect(event.getByRole('button')).toBeDisabled();
    expect(event.getByText('Already started')).toBeVisible();
  });

  it('says so when nothing is scheduled', async () => {
    showEvents();
    renderApp('/', userSession);

    expect(await screen.findByText('No upcoming events yet')).toBeVisible();
  });

  it('offers a retry when the events cannot be loaded', async () => {
    const error = { code: 'FORBIDDEN', message: 'Not today' };
    server.use(http.get('/api/events', () => HttpResponse.json({ error }, { status: 403 })));
    const user = renderApp('/', userSession);

    expect(await screen.findByRole('alert')).toHaveTextContent('Not today');
    showEvents(makeEvent());
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await ticket('Monsoon Static')).toBeVisible();
  });
});

describe('booking tickets', () => {
  const openDialog = async (event = makeEvent()) => {
    showEvents(event);
    const user = renderApp('/', userSession);
    await user.click(await screen.findByRole('button', { name: `Book ${event.name}` }));
    return { user, dialog: within(screen.getByRole('dialog', { name: event.name })) };
  };

  it('lets the user choose how many tickets and see the total before paying', async () => {
    const { user, dialog } = await openDialog();

    expect(dialog.getByLabelText('Tickets')).toHaveValue(1);
    await user.click(dialog.getByRole('button', { name: 'One more' }));
    await user.click(dialog.getByRole('button', { name: 'One more' }));
    expect(dialog.getByText('₹4,497')).toBeVisible();
    await user.click(dialog.getByRole('button', { name: 'One fewer' }));

    expect(dialog.getByLabelText('Tickets')).toHaveValue(2);
    expect(dialog.getByText('₹2,998')).toBeVisible();
  });

  it('keeps the choice between one ticket and the seats left', async () => {
    const { user, dialog } = await openDialog(makeEvent({ seatsAvailable: 2 }));

    expect(dialog.getByRole('button', { name: 'One fewer' })).toBeDisabled();
    await user.click(dialog.getByRole('button', { name: 'One more' }));
    expect(dialog.getByRole('button', { name: 'One more' })).toBeDisabled();
  });

  it.each(['0', '1.5', '200'])('does not submit %s typed tickets', async (typed) => {
    const { user, dialog } = await openDialog();

    await user.clear(dialog.getByLabelText('Tickets'));
    await user.type(dialog.getByLabelText('Tickets'), typed);

    expect(dialog.getByRole('button', { name: /^Book/ })).toBeDisabled();
    expect(dialog.getByText('Choose a whole number from 1 to 180')).toBeVisible();
  });

  it('books the tickets, confirms it and refreshes the seats', async () => {
    let sent: unknown;
    const { user, dialog } = await openDialog();
    server.use(
      http.post('/api/events/event-1/book', async ({ request }) => {
        sent = await request.json();
        showEvents(makeEvent({ seatsAvailable: 178 }));
        return HttpResponse.json(makeBooking(), { status: 201 });
      }),
    );

    await user.click(dialog.getByRole('button', { name: 'One more' }));
    await user.click(dialog.getByRole('button', { name: 'Book 2 tickets' }));

    expect(await dialog.findByText('Booked. Enjoy the show!')).toBeVisible();
    expect(sent).toEqual({ tickets: 2 });
    await user.click(dialog.getByRole('button', { name: 'Done' }));
    expect(await screen.findByText('178 seats left')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('leads from the confirmation to the bookings', async () => {
    const { user, dialog } = await openDialog();
    server.use(
      http.post('/api/events/event-1/book', () =>
        HttpResponse.json(makeBooking(), { status: 201 }),
      ),
      http.get('/api/bookings/me', () => HttpResponse.json([makeBooking()])),
    );

    await user.click(dialog.getByRole('button', { name: 'Book 1 ticket' }));
    await user.click(await dialog.findByRole('link', { name: 'See my bookings' }));

    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeVisible();
    expect(await ticket('Monsoon Static')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('explains a refusal and refreshes the seats when someone else was faster', async () => {
    const { user, dialog } = await openDialog();
    const error = { code: 'NOT_ENOUGH_SEATS', message: 'Only 1 seat is left' };
    server.use(
      http.post('/api/events/event-1/book', () => {
        showEvents(makeEvent({ seatsAvailable: 1 }));
        return HttpResponse.json({ error }, { status: 409 });
      }),
    );

    await user.click(dialog.getByRole('button', { name: 'One more' }));
    await user.click(dialog.getByRole('button', { name: 'Book 2 tickets' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent('Only 1 seat is left');
    await waitFor(() => expect(screen.getByText('Last seat')).toBeVisible());
  });
});
