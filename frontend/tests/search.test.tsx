import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeEvent, userSession } from './support/fixtures';
import { renderApp } from './support/render-app';
import { server } from './support/server';

describe('searching events', () => {
  let searches: URLSearchParams[];
  const lastSearch = () => Object.fromEntries(searches.at(-1) ?? []);

  beforeEach(() => {
    searches = [];
    server.use(
      http.get('/api/events', () => HttpResponse.json([makeEvent()])),
      http.get('/api/events/search', ({ request }) => {
        searches.push(new URL(request.url).searchParams);
        return HttpResponse.json([makeEvent({ name: 'Raag After Dark' })]);
      }),
    );
  });

  it('searches by name as the user types, among upcoming events only', async () => {
    const user = renderApp('/', userSession);

    await user.type(await screen.findByLabelText('Event name'), 'raag');

    expect(await screen.findByText('Raag After Dark')).toBeVisible();
    expect(lastSearch()).toEqual({ name: 'raag', from: expect.any(String) });
    const from = new Date(lastSearch().from!).getTime();
    expect(Math.abs(from - Date.now())).toBeLessThan(60_000);
  });

  it('waits for a pause in typing instead of searching on every key', async () => {
    const user = renderApp('/', userSession);

    await user.type(await screen.findByLabelText('Event name'), 'raag');
    await screen.findByText('Raag After Dark');

    expect(searches).toHaveLength(1);
  });

  it('filters by category', async () => {
    const user = renderApp('/', userSession);

    await user.click(await screen.findByRole('radio', { name: 'Theatre' }));

    await waitFor(() => expect(lastSearch()).toMatchObject({ category: 'theatre' }));
  });

  it('filters by venue, dates and prices', async () => {
    const user = renderApp('/', userSession);

    await user.click(await screen.findByText('More filters'));
    await user.type(screen.getByLabelText('Venue'), 'delhi');
    await user.type(screen.getByLabelText('From date'), '2090-07-01');
    await user.type(screen.getByLabelText('To date'), '2090-07-02');
    await user.type(screen.getByLabelText('Lowest price'), '100');
    await user.type(screen.getByLabelText('Highest price'), '900');

    // Whole days in the visitor's time zone, here India (UTC+05:30).
    await waitFor(() =>
      expect(lastSearch()).toEqual({
        venue: 'delhi',
        from: '2090-06-30T18:30:00.000Z',
        to: '2090-07-02T18:29:59.999Z',
        minPrice: '100',
        maxPrice: '900',
      }),
    );
  });

  it('can include events that have already started', async () => {
    const user = renderApp('/', userSession);

    await user.click(await screen.findByText('More filters'));
    await user.click(screen.getByLabelText('Include past events'));

    await waitFor(() => expect(searches).toHaveLength(1));
    expect(lastSearch()).toEqual({});
  });

  it('restores a search from its link', async () => {
    renderApp('/?name=raag&category=concert', userSession);

    expect(await screen.findByText('Raag After Dark')).toBeVisible();
    expect(screen.getByLabelText('Event name')).toHaveValue('raag');
    expect(screen.getByRole('radio', { name: 'Concert' })).toBeChecked();
  });

  it('can be cleared when nothing matches', async () => {
    server.use(http.get('/api/events/search', () => HttpResponse.json([])));
    const user = renderApp('/?name=opera', userSession);

    expect(await screen.findByText('No events match')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(await screen.findByText('Monsoon Static')).toBeVisible();
    expect(screen.getByLabelText('Event name')).toHaveValue('');
  });
});
