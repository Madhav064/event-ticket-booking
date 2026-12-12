import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminSession, makeEvent, userSession } from './support/fixtures';
import { renderApp } from './support/render-app';
import { server } from './support/server';

describe('trying the demo', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['Try as user', { email: 'asha@matinee.example', password: 'matinee-demo' }, userSession],
    ['Try as admin', { email: 'admin@matinee.example', password: 'matinee-admin' }, adminSession],
  ])('logs in with one click: %s', async (button, credentials, session) => {
    let sent: unknown;
    server.use(
      http.get('/api/events', () => HttpResponse.json([makeEvent()])),
      http.post('/api/auth/login', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(session);
      }),
    );
    vi.stubEnv('VITE_DEMO_LOGINS', 'true');
    const user = renderApp('/login');

    await user.click(screen.getByRole('button', { name: button }));

    expect(await screen.findByText(session.user.name)).toBeVisible();
    expect(sent).toEqual(credentials);
  });

  it('is offered only where the demo accounts exist', () => {
    renderApp('/login');

    expect(screen.getByRole('button', { name: 'Log in' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Try as/ })).not.toBeInTheDocument();
  });
});
