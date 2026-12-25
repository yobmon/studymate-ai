import { Menu, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onMenuClick, title }) {
  const { user, logout } = useAuth();

  return (
    <header className="h-14 bg-white/95 backdrop-blur-xs border-b border-[#E6E6E2] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-1.5 rounded-md text-[#52525B] hover:bg-black/5"
          aria-label="Open menu"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>
        <h1 className="text-[15px] font-semibold text-[#18181B] tracking-tight truncate">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        <Link
          to="/settings"
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F7F7F5] transition-colors"
        >
          <div className="h-6 w-6 rounded-full bg-[#18181B] text-white flex items-center justify-center text-[11px] font-semibold">
            {user?.full_name?.[0]?.toUpperCase() || 'S'}
          </div>
          <span className="hidden sm:inline text-[13px] font-medium text-[#3F3F46]">
            {user?.full_name}
          </span>
        </Link>

        <button
          onClick={logout}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-[#71717A] hover:text-[#B91C1C] hover:bg-red-50/70 transition-colors"
          title="Log out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
