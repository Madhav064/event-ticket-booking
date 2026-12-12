import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import type { EventItem } from '../src/api/types';
import { adminSession, makeEvent } from './support/fixtures';
import { renderApp } from './support/render-app';
import { server } from './support/server';

const showEvents = (...events: EventItem[]) =>
  server.use(http.get('/api/events/search', () => HttpResponse.json(events)));
const row = async (name: string | RegExp) => within(await screen.findByRole('row', { name }));
const dialog = (name: string) => within(screen.getByRole('dialog', { name }));
const existing = makeEvent({ startsAt: '2090-07-01T14:00:27.000Z' });

describe('the box office', () => {
  it('lists every event, past ones included, with its sales figures', async () => {
    showEvents(
      existing,
      makeEvent({ id: 'event-2', name: 'Old Show', startsAt: '2020-01-01T00:00:00Z' }),
    );
    renderApp('/admin', adminSession);

    const event = await row(/Monsoon Static/);
    expect(event.getByText('CONC-11')).toBeVisible();
    expect(event.getByText('180')).toBeVisible();
    expect((await row(/Old Show/)).getByText('Past')).toBeVisible();
  });

  it('adds an event', async () => {
    showEvents();
    let sent: unknown;
    server.use(
      http.post('/api/events', async ({ request }) => {
        sent = await request.json();
        showEvents(existing);
        return HttpResponse.json(existing, { status: 201 });
      }),
    );
    const user = renderApp('/admin', adminSession);

    await user.click(await screen.findByRole('button', { name: 'Add event' }));
    const form = dialog('Add an event');
    await user.type(form.getByLabelText('Event code'), 'CONC-11');
    await user.type(form.getByLabelText('Name'), 'Monsoon Static');
    await user.type(form.getByLabelText('Venue'), 'Siri Fort Auditorium, Delhi');
    await user.selectOptions(form.getByLabelText('Category'), 'Theatre');
    await user.type(form.getByLabelText('Date and time'), '2090-07-01T19:30');
    await user.type(form.getByLabelText('Ticket price (₹)'), '899.5');
    await user.type(form.getByLabelText('Seats'), '180');
    await user.click(form.getByRole('button', { name: 'Add event' }));

    expect(await row(/Monsoon Static/)).toBeDefined();
    expect(sent).toEqual({
      code: 'CONC-11',
      name: 'Monsoon Static',
      venue: 'Siri Fort Auditorium, Delhi',
      category: 'theatre',
      startsAt: '2090-07-01T14:00:00.000Z',
      price: 899.5,
      seatsAvailable: 180,
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('edits an event, starting from its current details and without touching seats', async () => {
    showEvents(existing);
    let sent: unknown;
    server.use(
      http.put('/api/events/event-1', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(existing);
      }),
    );
    const user = renderApp('/admin', adminSession);

    await user.click((await row(/Monsoon/)).getByRole('button', { name: 'Edit Monsoon Static' }));
    const form = dialog('Edit event');
    expect(form.getByLabelText('Date and time')).toHaveValue('2090-07-01T19:30');
    expect(form.queryByLabelText('Seats')).not.toBeInTheDocument();
    await user.clear(form.getByLabelText('Name'));
    await user.type(form.getByLabelText('Name'), 'Winter Static');
    await user.click(form.getByRole('button', { name: 'Save changes' }));

    const { id: _id, seatsAvailable: _seats, ...details } = existing;
    await vi.waitFor(() => expect(sent).toEqual({ ...details, name: 'Winter Static' }));
  });

  it('shows why the server refused an event', async () => {
    showEvents(existing);
    const error = { code: 'EVENT_CODE_TAKEN', message: 'Event code CONC-11 is already in use' };
    server.use(
      http.put('/api/events/event-1', () => HttpResponse.json({ error }, { status: 409 })),
    );
    const user = renderApp('/admin', adminSession);

    await user.click((await row(/Monsoon/)).getByRole('button', { name: 'Edit Monsoon Static' }));
    await user.click(dialog('Edit event').getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('CONC-11 is already in use');
  });

  it('adds seats', async () => {
    showEvents(existing);
    server.use(
      http.post('/api/events/event-1/add-seats', async ({ request }) => {
        const { seats } = (await request.json()) as { seats: number };
        const updated = { ...existing, seatsAvailable: 180 + seats };
        showEvents(updated);
        return HttpResponse.json(updated);
      }),
    );
    const user = renderApp('/admin', adminSession);

    await user.click(
      (await row(/Monsoon/)).getByRole('button', { name: 'Add seats to Monsoon Static' }),
    );
    const form = dialog('Add seats');
    await user.type(form.getByLabelText('Seats to add'), '50');
    await user.click(form.getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByText('230')).toBeVisible();
  });

  it('deletes an event after asking for confirmation', async () => {
    showEvents(existing);
    server.use(
      http.delete('/api/events/event-1', () => {
        showEvents();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = renderApp('/admin', adminSession);

    await user.click((await row(/Monsoon/)).getByRole('button', { name: 'Delete Monsoon Static' }));
    await user.click(dialog('Delete this event?').getByRole('button', { name: 'Delete event' }));

    expect(await screen.findByText('No events yet')).toBeVisible();
  });
});
