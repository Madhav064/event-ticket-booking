import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './auth-context';

/**
 * Sends visitors to the login page, which remembers where they were going.
 * Choosing to log out is the exception: whoever logs in next starts afresh.
 */
export function RequireUser() {
  const { user, endedBy } = useAuth();
  const { pathname, search } = useLocation();

  if (user) return <Outlet />;
  const state = endedBy === 'user' ? undefined : { returnTo: pathname + search };
  return <Navigate to="/login" replace state={state} />;
}

/** Keeps the admin screens out of the way. The backend enforces the actual permission. */
export function RequireAdmin() {
  return useAuth().user?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />;
}

/** Once logged in, continues to the page the visitor asked for. */
export function RequireVisitor() {
  const { user } = useAuth();
  const { state } = useLocation();

  return user ? <Navigate to={state?.returnTo ?? '/'} replace /> : <Outlet />;
}
