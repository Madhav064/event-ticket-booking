import type { Session } from '../api/types';

export const SESSION_KEY = 'matinee.session';

export function readSession(): Session | undefined {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) ?? '') as Session;
  } catch {
    return undefined;
  }
}

export function writeSession(session: Session | undefined): void {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}
