import { Link, NavLink, Outlet } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { CanvasCursor } from './CanvasCursor';
import { AnimatedBackground } from './AnimatedBackground';
import { useAuthStore } from '../stores/useAuthStore';

export function Layout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden text-text">
      <AnimatedBackground />
      <CanvasCursor />

      <header className="relative z-10 border-b border-border bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to={isAuthenticated ? '/account' : '/login'}
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg pr-2 transition-opacity hover:opacity-85"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-ink">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight text-text">OtpGate</span>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-1.5">
            {isAuthenticated ? (
              <NavLink
                to="/account"
                className={({ isActive }) =>
                  `inline-flex h-11 min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-surface-elevated text-accent-text border border-border'
                      : 'text-text-muted hover:text-text'
                  }`
                }
              >
                Account
              </NavLink>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `inline-flex h-11 min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-accent-text font-semibold'
                        : 'text-text-muted hover:text-text'
                    }`
                  }
                >
                  Sign in
                </NavLink>
                <NavLink
                  to="/register"
                  className={({ isActive }) =>
                    `inline-flex h-11 min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-accent-text font-semibold'
                        : 'text-text-muted hover:text-text'
                    }`
                  }
                >
                  Register
                </NavLink>
              </>
            )}
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
