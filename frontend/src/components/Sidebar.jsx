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
  PanelLeftClose,
  PanelLeftOpen,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Study Tools',
    items: [
      { to: '/tutor', label: 'AI Tutor', icon: MessageSquare },
      { to: '/materials', label: 'Study Materials', icon: FileText },
      { to: '/summarizer', label: 'Summarizer', icon: AlignLeft },
      { to: '/playground', label: 'Coding Playground', icon: Code2 },
    ],
  },
  {
    label: 'Practice & Analytics',
    items: [
      { to: '/quiz-generator', label: 'Quiz Generator', icon: HelpCircle },
      { to: '/exams', label: 'Practice Exams', icon: ClipboardCheck },
      { to: '/progress', label: 'My Progress', icon: TrendingUp },
    ],
  },
  {
    label: 'Account',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

export default function Sidebar({ open, onClose, collapsed = false, onToggleCollapse }) {
  const { user } = useAuth();
  const initial = user?.full_name?.[0]?.toUpperCase() || 'S';
  const metaLine = user?.major_or_focus || user?.education_level || 'Academic workspace';

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-zinc-950/35 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 bg-canvas border-r border-line flex flex-col transition-all duration-200 lg:static lg:translate-x-0 ${
          collapsed ? 'lg:w-[68px]' : 'w-64 lg:w-60'
        } ${open ? 'translate-x-0 w-64' : '-translate-x-full'}`}
      >
        {/* Brand Header */}
        <div
          className={`h-14 flex items-center border-b border-line shrink-0 ${
            collapsed ? 'lg:justify-center px-3 lg:px-2' : 'justify-between px-4'
          }`}
        >
          <NavLink
            to="/dashboard"
            onClick={onClose}
            className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'lg:justify-center' : ''}`}
            title="StudyMate AI"
          >
            <div className="h-7 w-7 rounded-lg bg-ink-strong text-white flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(24,24,27,0.2)]">
              <BookOpen className="h-3.5 w-3.5" strokeWidth={2.2} />
            </div>
            <div className={`flex items-baseline gap-1.5 truncate ${collapsed ? 'lg:hidden' : ''}`}>
              <span className="text-[15px] font-semibold tracking-tight text-ink-strong">
                StudyMate
              </span>
              <span className="text-[10px] font-semibold text-accent bg-accent-soft px-1.5 py-0.5 rounded uppercase tracking-wider leading-none">
                AI
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-ink-muted hover:bg-black/5 hover:text-ink-strong transition-colors"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 px-2.5 py-3 space-y-4 overflow-y-auto sm-scroll" aria-label="Primary navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p
                className={`px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle ${
                  collapsed ? 'lg:hidden' : ''
                }`}
              >
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onClose}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      `group relative flex items-center rounded-lg text-[13px] font-medium transition-all duration-150 ${
                        collapsed ? 'lg:justify-center px-2.5 py-2' : 'gap-2.5 px-2.5 py-2'
                      } ${
                        isActive
                          ? 'bg-surface text-ink-strong shadow-[0_1px_2px_rgba(24,24,27,0.06)] border border-line'
                          : 'text-ink-secondary hover:bg-black/[0.04] hover:text-ink-strong border border-transparent'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            className={`absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-accent ${
                              collapsed ? 'lg:hidden' : ''
                            }`}
                          />
                        )}
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            isActive ? 'text-accent' : 'text-ink-muted group-hover:text-ink-strong'
                          }`}
                          strokeWidth={1.85}
                        />
                        <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{label}</span>
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer: Profile preview & desktop collapse toggle */}
        <div className="p-2.5 border-t border-line space-y-1.5 shrink-0">
          {user && (
            <NavLink
              to="/settings"
              onClick={onClose}
              title={collapsed ? user.full_name : undefined}
              className={`flex items-center rounded-lg hover:bg-surface/80 border border-transparent hover:border-line transition-colors ${
                collapsed ? 'lg:justify-center p-1.5' : 'gap-2.5 p-2'
              }`}
            >
              <div className="h-7 w-7 rounded-full bg-ink-strong text-white flex items-center justify-center text-[11px] font-semibold shrink-0">
                {initial}
              </div>
              <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
                <p className="text-[12.5px] font-semibold text-ink-strong truncate leading-tight">
                  {user.full_name}
                </p>
                <p className="text-[11px] text-ink-muted truncate leading-tight mt-0.5">
                  {metaLine}
                </p>
              </div>
            </NavLink>
          )}

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={`hidden lg:flex w-full items-center rounded-lg text-[12px] font-medium text-ink-muted hover:text-ink-strong hover:bg-black/[0.04] transition-colors cursor-pointer ${
                collapsed ? 'justify-center p-2' : 'gap-2 px-2.5 py-1.5'
              }`}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <>
                  <PanelLeftClose className="h-3.5 w-3.5" />
                  <span>Collapse sidebar</span>
                </>
              )}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
