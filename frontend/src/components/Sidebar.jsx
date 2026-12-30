import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquare,
  FileText,
  AlignLeft,
  HelpCircle,
  ClipboardCheck,
  TrendingUp,
  Code2,
  Settings,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tutor', label: 'AI Tutor', icon: MessageSquare },
  { to: '/playground', label: 'Coding Playground', icon: Code2 },
  { to: '/materials', label: 'Study Materials', icon: FileText },
  { to: '/summarizer', label: 'Summarizer', icon: AlignLeft },
  { to: '/quiz-generator', label: 'Quiz Generator', icon: HelpCircle },
  { to: '/exams', label: 'Practice Exams', icon: ClipboardCheck },
  { to: '/progress', label: 'My Progress', icon: TrendingUp },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-zinc-950/30 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-[#F7F7F5] border-r border-[#E6E6E2] flex flex-col transition-transform duration-150 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-[#E6E6E2]">
          <NavLink to="/dashboard" className="flex items-baseline gap-1.5 px-1">
            <span className="text-[15px] font-semibold tracking-tight text-[#18181B]">
              StudyMate
            </span>
            <span className="text-[11px] font-medium text-[#71717A] uppercase tracking-wider">
              AI
            </span>
          </NavLink>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md text-[#71717A] hover:bg-black/5 hover:text-[#18181B]"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#E6E6E2]'
                    : 'text-[#52525B] hover:bg-black/[0.04] hover:text-[#18181B] border border-transparent'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 opacity-75" strokeWidth={1.75} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-[#E6E6E2]">
          <p className="text-[11px] font-medium text-[#71717A] leading-relaxed px-1">
            Academic Workspace • Private to your account
          </p>
        </div>
      </aside>
    </>
  );
}
