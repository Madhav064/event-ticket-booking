import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { createApiClient } from '../api/client';
import type { Session } from '../api/types';
import { AuthContext, type Auth } from './auth-context';
import { readSession, writeSession } from './session-storage';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState(readSession);
  const [endedBy, setEndedBy] = useState<Auth['endedBy']>();

  const changeSession = useCallback(
    (next: Session | undefined, by?: Auth['endedBy']) => {
      writeSession(next);
      setSession(next);
      setEndedBy(by);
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
        onSessionEnded: () => changeSession(undefined, 'server'),
      }),
      endedBy,
      logIn: (next: Session) => changeSession(next),
      logOut: () => changeSession(undefined, 'user'),
    }),
    [session, endedBy, changeSession],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}
