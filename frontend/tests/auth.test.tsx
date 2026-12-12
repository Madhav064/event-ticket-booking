import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminSession, makeEvent, userSession } from './support/fixtures';
import { renderApp } from './support/render-app';
import { server } from './support/server';

const refuse = (status: number, error: object) => () => HttpResponse.json({ error }, { status });

describe('signing in and out', () => {
  beforeEach(() => {
    server.use(http.get('/api/events', () => HttpResponse.json([makeEvent()])));
  });

  it('sends visitors who are not logged in to the login page', async () => {
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible();
  });

  it('logs in, opens the events and stays logged in', async () => {
    let sent: unknown;
    server.use(
      http.post('/api/auth/login', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(userSession);
      }),
    );
    const user = renderApp('/login');

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Monsoon Static')).toBeVisible();
    expect(screen.getByText('Asha Verma')).toBeVisible();
    expect(sent).toEqual({ email: 'asha@example.com', password: 'secret-password' });
    expect(Object.values(localStorage)).toContain(JSON.stringify(userSession));
  });

  it('explains a failed login and keeps what was typed', async () => {
    const error = { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' };
    server.use(http.post('/api/auth/login', refuse(401, error)));
    const user = renderApp('/login');

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
    expect(screen.getByLabelText('Email')).toHaveValue('asha@example.com');
  });

  it('registers a new account and logs straight in', async () => {
    server.use(
      http.post('/api/auth/register', () => HttpResponse.json(userSession, { status: 201 })),
    );
    const user = renderApp('/login');

    await user.click(screen.getByRole('link', { name: 'Create an account' }));
    await user.type(screen.getByLabelText('Name'), 'Asha Verma');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Monsoon Static')).toBeVisible();
  });

  it("shows the server's complaint next to the field it is about", async () => {
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'Enter a valid email address',
      details: { email: ['Enter a valid email address'] },
    };
    server.use(http.post('/api/auth/register', refuse(400, error)));
    const user = renderApp('/register');

    await user.type(screen.getByLabelText('Name'), 'Asha');
    await user.type(screen.getByLabelText('Email'), 'asha@example');
    await user.type(screen.getByLabelText('Password'), 'secret-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByLabelText('Email')).toHaveAccessibleDescription(
      'Enter a valid email address',
    );
  });

  it('logs out', async () => {
    const user = renderApp('/', userSession);

    await user.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible();
    expect(localStorage).toHaveLength(0);
  });

  it('returns to the login page when the session has expired', async () => {
    const error = { code: 'UNAUTHENTICATED', message: 'Log in to continue' };
    server.use(http.get('/api/events', refuse(401, error)));
    renderApp('/', userSession);

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Your session has ended. Log in again.');
  });

  describe('opening a link while logged out', () => {
    const fillInLogin = async (user: ReturnType<typeof renderApp>) => {
      await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
      await user.type(screen.getByLabelText('Password'), 'secret-password');
      await user.click(screen.getByRole('button', { name: 'Log in' }));
    };

    beforeEach(() => {
      server.use(
        http.post('/api/auth/login', () => HttpResponse.json(userSession)),
        http.post('/api/auth/register', () => HttpResponse.json(userSession, { status: 201 })),
        http.get('/api/bookings/me', () => HttpResponse.json([])),
        http.get('/api/events/search', () => HttpResponse.json([makeEvent()])),
      );
    });

    it('continues to that page after logging in', async () => {
      const user = renderApp('/bookings');

      await fillInLogin(user);

      expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeVisible();
    });

    it('keeps the filters of a shared search', async () => {
      const user = renderApp('/?name=monsoon&category=concert');

      await fillInLogin(user);

      expect(await screen.findByLabelText('Event name')).toHaveValue('monsoon');
      expect(screen.getByRole('radio', { name: 'Concert' })).toBeChecked();
    });

    it('continues to that page after registering instead', async () => {
      const user = renderApp('/bookings');

      await user.click(await screen.findByRole('link', { name: 'Create an account' }));
      await user.type(screen.getByLabelText('Name'), 'Asha Verma');
      await user.type(screen.getByLabelText('Email'), 'asha@example.com');
      await user.type(screen.getByLabelText('Password'), 'secret-password');
      await user.click(screen.getByRole('button', { name: 'Create account' }));

      expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeVisible();
    });

    it('starts at the events after someone chose to log out', async () => {
      const user = renderApp('/bookings', userSession);

      await user.click(await screen.findByRole('button', { name: 'Log out' }));
      await fillInLogin(user);

      expect(await screen.findByText('Monsoon Static')).toBeVisible();
    });
  });

  it('shows the box office to admins only', async () => {
    renderApp('/', adminSession);

    expect(await screen.findByRole('link', { name: 'Box office' })).toBeVisible();
  });

  it('hides the box office from regular users, even by URL', async () => {
    renderApp('/admin', userSession);

    expect(await screen.findByText('Monsoon Static')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Box office' })).not.toBeInTheDocument();
  });
});
