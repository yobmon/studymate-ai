import { Menu, LogOut, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onMenuClick, title, subtitle, actions }) {
  const { user, logout } = useAuth();

  return (
    <header className="h-14 bg-surface/92 backdrop-blur-md border-b border-line px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-1.5 -ml-1 rounded-lg text-ink-secondary hover:bg-well hover:text-ink-strong transition-colors"
          aria-label="Open menu"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>
        <div className="min-w-0 flex items-baseline gap-2.5">
          <h1 className="text-[15px] sm:text-[15.5px] font-semibold text-ink-strong tracking-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <span className="hidden md:inline text-[12px] text-ink-muted truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {actions}

        {user?.daily_target_minutes ? (
          <Link
            to="/settings"
            className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-canvas border border-line text-[11.5px] font-medium text-ink-secondary hover:border-line-strong hover:text-ink-strong transition-colors tabular-nums"
            title="Daily study target"
          >
            <Target className="h-3.5 w-3.5 text-accent" />
            <span>{user.daily_target_minutes}m / day</span>
          </Link>
        ) : null}

        <Link
          to="/settings"
          className="flex items-center gap-2 h-8 px-2 rounded-lg hover:bg-canvas border border-transparent hover:border-line transition-colors"
        >
          <div className="h-6 w-6 rounded-full bg-ink-strong text-white flex items-center justify-center text-[11px] font-semibold shrink-0">
            {user?.full_name?.[0]?.toUpperCase() || 'S'}
          </div>
          <span className="hidden sm:inline text-[12.5px] font-medium text-ink max-w-[140px] truncate">
            {user?.full_name}
          </span>
        </Link>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12.5px] font-medium text-ink-muted hover:text-danger hover:bg-danger-soft/80 transition-colors cursor-pointer"
          title="Log out"
          aria-label="Logout"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
