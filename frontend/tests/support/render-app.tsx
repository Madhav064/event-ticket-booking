import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../../src/App';
import type { Session } from '../../src/api/types';
import { SESSION_KEY } from '../../src/auth/session-storage';

/** Renders the whole application at a URL, optionally already logged in. */
export function renderApp(path: string, session?: Session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return userEvent.setup();
}
