import { Play, Save, Sun, Moon, Wand2 } from 'lucide-react';
import ProjectManager from './ProjectManager';

export default function EditorToolbar({
  projects,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onRun,
  onSave,
  onFormat,
  saving,
  theme,
  onToggleTheme,
  mobileTab,
  onMobileTabChange,
}) {
  return (
    <div className="bg-white border-b border-[#E6E6E2] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
      <ProjectManager
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={onSelectProject}
        onCreateProject={onCreateProject}
        onRenameProject={onRenameProject}
        onDeleteProject={onDeleteProject}
      />

      {/* Mobile View Switcher */}
      <div className="flex lg:hidden items-center rounded-lg bg-[#F7F7F5] p-0.5 border border-[#E6E6E2]">
        {[
          { id: 'editor', label: 'Code' },
          { id: 'preview', label: 'Preview' },
          { id: 'ai', label: 'AI' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onMobileTabChange(t.id)}
            className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium ${
              mobileTab === t.id ? 'bg-white text-[#18181B] shadow-2xs' : 'text-[#71717A]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onFormat}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E6E2] bg-[#F7F7F5] text-[12px] font-medium text-[#3F3F46] hover:bg-[#EFEFEB]"
          title="Format active file"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Format</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="p-1.5 rounded-lg border border-[#E6E6E2] bg-[#F7F7F5] text-[#3F3F46] hover:bg-[#EFEFEB]"
          title={theme === 'dark' ? 'Switch to light editor' : 'Switch to dark editor'}
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E6E2] bg-[#F7F7F5] text-[12px] font-medium text-[#18181B] hover:bg-[#EFEFEB] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={onRun}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-[12px] font-medium hover:bg-[#1E40AF] transition-colors"
        >
          <Play className="h-3.5 w-3.5" />
          <span>Run</span>
        </button>
      </div>
    </div>
  );
}
