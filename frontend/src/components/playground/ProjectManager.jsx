import { useState } from 'react';
import { FolderPlus, Pencil, Trash2, Check, X } from 'lucide-react';

export default function ProjectManager({
  projects,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
}) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLang, setNewLang] = useState('web');
  const [renaming, setRenaming] = useState(false);
  const [renameVal, setRenameVal] = useState('');

  const activeProject = projects.find((p) => p.id === activeProjectId);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateProject(newName.trim(), newLang);
    setNewName('');
    setCreating(false);
  };

  const handleRename = (e) => {
    e.preventDefault();
    if (!renameVal.trim() || !activeProject) return;
    onRenameProject(activeProject.id, renameVal.trim());
    setRenaming(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {renaming && activeProject ? (
        <form onSubmit={handleRename} className="flex items-center gap-1">
          <input
            type="text"
            autoFocus
            value={renameVal}
            onChange={(e) => setRenameVal(e.target.value)}
            className="rounded-md border border-[#1D4ED8] px-2.5 py-1 text-[12.5px] bg-white"
          />
          <button type="submit" className="p-1 text-[#15803D]" title="Save name">
            <Check className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setRenaming(false)} className="p-1 text-[#71717A]">
            <X className="h-3.5 w-3.5" />
          </button>
        </form>
      ) : (
        <select
          value={activeProjectId || ''}
          onChange={(e) => onSelectProject(Number(e.target.value))}
          className="rounded-lg border border-[#E6E6E2] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#18181B]"
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}

      {creating ? (
        <form onSubmit={handleCreate} className="flex items-center gap-1">
          <input
            type="text"
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Project name"
            className="rounded-md border border-[#1D4ED8] px-2.5 py-1 text-[12.5px] bg-white w-32"
          />
          <select
            value={newLang}
            onChange={(e) => setNewLang(e.target.value)}
            className="rounded-md border border-[#E6E6E2] px-2 py-1 text-[12px] bg-white"
          >
            <option value="web">Web</option>
            <option value="python">Python</option>
          </select>
          <button type="submit" className="p-1 text-[#15803D]" title="Create">
            <Check className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setCreating(false)} className="p-1 text-[#71717A]">
            <X className="h-3.5 w-3.5" />
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E6E2] bg-[#F7F7F5] text-[12px] font-medium text-[#18181B] hover:bg-[#EFEFEB]"
          title="New project"
        >
          <FolderPlus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New</span>
        </button>
      )}

      {activeProject && !renaming && (
        <>
          <button
            type="button"
            onClick={() => {
              setRenaming(true);
              setRenameVal(activeProject.name);
            }}
            className="p-1.5 rounded-lg text-[#71717A] hover:text-[#18181B] hover:bg-[#F7F7F5]"
            title="Rename project"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {projects.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteProject(activeProject.id)}
              className="p-1.5 rounded-lg text-[#71717A] hover:text-[#B91C1C] hover:bg-red-50"
              title="Delete project"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </>
      )}
    </div>
  );
}
