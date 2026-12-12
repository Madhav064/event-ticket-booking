import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { createApiClient } from '../api/client';
import type { Session } from '../api/types';
import { AuthContext } from './auth-context';
import { readSession, writeSession } from './session-storage';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState(readSession);
  const [sessionEnded, setSessionEnded] = useState(false);

  const changeSession = useCallback(
    (next: Session | undefined) => {
      writeSession(next);
      setSession(next);
      setSessionEnded(false);
      // The next person to log in must never see this one's cached bookings.
      queryClient.clear();
    },
    [queryClient],
  );

  const auth = useMemo(
    () => ({
      user: session?.user,
      api: createApiClient({
        token: session?.token,
        onSessionEnded: () => {
          changeSession(undefined);
          setSessionEnded(true);
        },
      }),
      sessionEnded,
      logIn: changeSession,
      logOut: () => changeSession(undefined),
    }),
    [session, sessionEnded, changeSession],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}
