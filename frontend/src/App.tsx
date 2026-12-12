import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { BoxOfficePage } from './admin/BoxOfficePage';
import { ApiError } from './api/api-error';
import { AuthProvider } from './auth/AuthProvider';
import { RequireAdmin, RequireUser, RequireVisitor } from './auth/guards';
import { LoginPage } from './auth/LoginPage';
import { RegisterPage } from './auth/RegisterPage';
import { BookingsPage } from './bookings/BookingsPage';
import { Layout } from './components/Layout';
import { EventsPage } from './events/EventsPage';

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // Repeating a request the server understood and refused cannot help.
        retry: (failures, error) =>
          failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });

/** Must be rendered inside a router. */
export function App() {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Routes>
          <Route element={<RequireVisitor />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route element={<RequireUser />}>
            <Route element={<Layout />}>
              <Route index element={<EventsPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
              <Route element={<RequireAdmin />}>
                <Route path="/admin" element={<BoxOfficePage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </QueryClientProvider>
  );
}
