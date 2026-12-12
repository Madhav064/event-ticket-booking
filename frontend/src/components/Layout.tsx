import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/auth-context';

const linkStyle = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center border-b-4 font-bold ${isActive ? 'border-comedy' : 'border-transparent hover:border-white/40'}`;

export function Layout() {
  const { user, logOut } = useAuth();

  return (
    <>
      <header className="bg-ink text-white [&_:focus-visible]:outline-comedy">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 gap-y-1 px-4 py-3">
          <NavLink to="/" className="font-display text-4xl leading-none font-black uppercase">
            Matinee
          </NavLink>
          <div className="ml-auto flex items-center gap-4 text-sm sm:order-last">
            <span className="max-w-40 truncate">{user?.name}</span>
            <button type="button" onClick={logOut} className="min-h-11 font-bold underline">
              Log out
            </button>
          </div>
          <nav aria-label="Main" className="flex w-full gap-6 sm:w-auto">
            <NavLink to="/" end className={linkStyle}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkStyle}>
              My bookings
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={linkStyle}>
                Box office
              </NavLink>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </>
  );
}
