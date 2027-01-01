import { useState } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';

export default function DashboardLayout({
  title,
  subtitle,
  actions,
  fullWidth = false,
  noPadding = false,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('studymate_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('studymate_sidebar_collapsed', String(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen flex bg-canvas text-ink-strong">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          title={title}
          subtitle={subtitle}
          actions={actions}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main
          className={`flex-1 w-full mx-auto ${
            noPadding ? 'p-2 sm:p-3 lg:p-4' : 'p-4 sm:p-6 lg:p-8'
          } ${fullWidth ? 'max-w-none' : 'max-w-[1240px]'}`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
