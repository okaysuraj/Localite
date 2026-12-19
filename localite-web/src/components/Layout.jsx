import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  House,
  Compass,
  PlusCircle,
  Users,
  ChatCircleDots,
  Bell,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Avatar } from './UI';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Nearby', icon: House },
  { to: '/events', label: 'Explore', icon: Compass },
  { to: '/events/create', label: 'Organize', icon: PlusCircle },
  { to: '/network', label: 'People', icon: Users },
];

export function Layout({ children }) {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const location = useLocation();
  const isChatThread =
    /^\/messages\/\d+/.test(location.pathname) || /^\/events\/\d+\/chat/.test(location.pathname);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to={user?.id ? '/dashboard' : '/'} className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-sm font-bold text-white">
              L
            </span>
            <span className="text-lg font-bold tracking-tight text-fg">Localite</span>
          </Link>

          {user?.id ? (
            <>
              <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-accent-subtle text-accent'
                          : 'text-fg-muted hover:bg-bg-subtle hover:text-fg'
                      }`
                    }
                  >
                    <Icon size={18} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="flex items-center gap-1.5">
                <Link
                  to="/messages"
                  aria-label="Messages"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-fg-muted transition hover:bg-bg-subtle hover:text-fg"
                >
                  <ChatCircleDots size={21} />
                </Link>
                <Link
                  to="/notifications"
                  aria-label="Notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl text-fg-muted transition hover:bg-bg-subtle hover:text-fg"
                >
                  <Bell size={21} />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white tabular-nums">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/settings"
                  aria-label="Your profile"
                  className="ml-1 rounded-full ring-2 ring-transparent transition hover:ring-accent/30"
                >
                  <Avatar user={user} size="sm" />
                </Link>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/events"
                className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-fg-muted hover:bg-bg-subtle hover:text-fg sm:inline-flex"
              >
                Explore
              </Link>
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-fg hover:bg-bg-subtle"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Join
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className={`flex-1 ${user?.id && !isChatThread ? 'pb-20 md:pb-8' : ''}`}>
        {children}
      </main>

      {!isChatThread && (
        <footer className="hidden border-t border-border bg-surface md:block">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-fg-muted">
            <p>Localite · A little closer to your community.</p>
            <div className="flex items-center gap-5">
              <Link to="/terms" className="hover:text-fg transition">
                Terms of Service
              </Link>
              <Link to="/privacy" className="hover:text-fg transition">
                Privacy Policy
              </Link>
            </div>
          </div>
        </footer>
      )}

      {user?.id && !isChatThread && (
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface/95 backdrop-blur md:hidden"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                  isActive ? 'text-accent' : 'text-fg-muted'
                }`
              }
            >
              <Icon size={21} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
