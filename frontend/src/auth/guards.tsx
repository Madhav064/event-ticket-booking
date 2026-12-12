import { Navigate, Outlet } from 'react-router';
import { useAuth } from './auth-context';

export function RequireUser() {
  return useAuth().user ? <Outlet /> : <Navigate to="/login" replace />;
}

/** Keeps the admin screens out of the way. The backend enforces the actual permission. */
export function RequireAdmin() {
  return useAuth().user?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />;
}

export function RequireVisitor() {
  return useAuth().user ? <Navigate to="/" replace /> : <Outlet />;
}
