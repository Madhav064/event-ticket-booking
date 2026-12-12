import { createContext, use } from 'react';
import type { ApiClient } from '../api/client';
import type { Session, User } from '../api/types';

export interface Auth {
  user: User | undefined;
  /** Talks to the backend as the current user. */
  api: ApiClient;
  /** Who ended the last session: the user by logging out, or the server by refusing the token. */
  endedBy: 'user' | 'server' | undefined;
  logIn: (session: Session) => void;
  logOut: () => void;
}

export const AuthContext = createContext<Auth | undefined>(undefined);

export function useAuth(): Auth {
  const auth = use(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}

export const useApi = (): ApiClient => useAuth().api;
