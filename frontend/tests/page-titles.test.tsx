import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminSession } from './support/fixtures';
import { renderApp } from './support/render-app';
import { server } from './support/server';

describe('the browser tab', () => {
  beforeEach(() => {
    const nothing = () => HttpResponse.json([]);
    server.use(
      http.get('/api/events', nothing),
      http.get('/api/events/search', nothing),
      http.get('/api/bookings/me', nothing),
    );
  });

  it.each([
    ['/login', undefined, 'Log in | Matinee'],
    ['/register', undefined, 'Create your account | Matinee'],
    ['/', adminSession, 'Events | Matinee'],
    ['/bookings', adminSession, 'My bookings | Matinee'],
    ['/admin', adminSession, 'Box office | Matinee'],
  ])('names the page at %s', async (path, session, title) => {
    renderApp(path, session);

    await waitFor(() => expect(document.title).toBe(title));
  });
});
