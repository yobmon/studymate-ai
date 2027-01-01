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
    <div className="bg-surface border-b border-line px-3 py-2 flex flex-wrap items-center justify-between gap-2">
      <ProjectManager
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={onSelectProject}
        onCreateProject={onCreateProject}
        onRenameProject={onRenameProject}
        onDeleteProject={onDeleteProject}
      />

      {/* Mobile / Tablet View Switcher */}
      <div className="flex lg:hidden items-center rounded-lg bg-well p-0.5 border border-line">
        {[
          { id: 'files', label: 'Files' },
          { id: 'editor', label: 'Code' },
          { id: 'preview', label: 'Preview' },
          { id: 'ai', label: 'AI' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onMobileTabChange(t.id)}
            className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
              mobileTab === t.id
                ? 'bg-surface text-ink-strong shadow-[0_1px_2px_rgba(24,24,27,0.06)]'
                : 'text-ink-muted hover:text-ink-strong'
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
          className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-line bg-canvas text-[12px] font-medium text-ink hover:bg-well transition-colors cursor-pointer"
          title="Format active file"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Format</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-line bg-canvas text-ink hover:bg-well transition-colors cursor-pointer"
          title={theme === 'dark' ? 'Switch to light editor' : 'Switch to dark editor'}
          aria-label={theme === 'dark' ? 'Switch to light editor' : 'Switch to dark editor'}
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-line bg-canvas text-[12px] font-medium text-ink-strong hover:bg-well disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={onRun}
          className="h-8 inline-flex items-center gap-1 px-3 rounded-lg bg-accent text-white text-[12px] font-medium hover:bg-accent-hover transition-colors shadow-[0_1px_2px_rgba(37,78,219,0.2)] cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          <span>Run</span>
        </button>
      </div>
    </div>
  );
}
