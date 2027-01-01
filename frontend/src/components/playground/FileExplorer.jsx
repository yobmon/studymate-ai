import { useState } from 'react';
import { FileCode, Plus, Pencil, Trash2, Check, X } from 'lucide-react';

export default function FileExplorer({
  files,
  activeFileId,
  onSelect,
  onCreateFile,
  onRenameFile,
  onDeleteFile,
}) {
  const [creating, setCreating] = useState(false);
  const [newPath, setNewPath] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editPath, setEditPath] = useState('');

  const handleCreate = (e) => {
    e.preventDefault();
    const trimmed = newPath.trim();
    if (!trimmed) return;
    onCreateFile(trimmed);
    setNewPath('');
    setCreating(false);
  };

  const handleRename = (fileId) => {
    const trimmed = editPath.trim();
    if (!trimmed) return;
    onRenameFile(fileId, trimmed);
    setEditingId(null);
  };

  return (
    <div className="h-full flex flex-col bg-canvas border-r border-line">
      <div className="px-3 py-2.5 border-b border-line flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Files
        </span>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="p-1 rounded-md hover:bg-black/5 text-ink-secondary hover:text-ink-strong cursor-pointer"
          title="New file (.js, .html, .css, .json, .py)"
          aria-label="New file"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="p-2 border-b border-line flex items-center gap-1">
          <input
            type="text"
            autoFocus
            value={newPath}
            onChange={(e) => setNewPath(e.target.value)}
            placeholder="app.py or script.js"
            className="flex-1 min-w-0 rounded-md border border-line bg-surface px-2 py-1 text-[12px] focus:outline-none focus:border-accent"
          />
          <button type="submit" className="p-1 text-success cursor-pointer" aria-label="Confirm new file">
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCreating(false)}
            className="p-1 text-ink-muted cursor-pointer"
            aria-label="Cancel new file"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </form>
      )}

      <div className="flex-1 overflow-y-auto sm-scroll p-1.5 space-y-0.5">
        {files.map((f) => {
          const isActive = f.id === activeFileId;
          if (editingId === f.id) {
            return (
              <div key={f.id} className="flex items-center gap-1 px-1.5 py-1">
                <input
                  type="text"
                  autoFocus
                  value={editPath}
                  onChange={(e) => setEditPath(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRename(f.id)}
                  className="flex-1 min-w-0 rounded border border-accent bg-surface px-1.5 py-0.5 text-[12px] focus:outline-none"
                />
                <button onClick={() => handleRename(f.id)} className="text-[#15803D]">
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => setEditingId(null)} className="text-[#71717A]">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          }

          return (
            <div
              key={f.id}
              onClick={() => onSelect(f.id)}
              className={`group flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg cursor-pointer text-[12.5px] transition-colors ${
                isActive
                  ? 'bg-surface text-ink-strong font-medium border border-line shadow-[0_1px_2px_rgba(24,24,27,0.04)]'
                  : 'text-ink-secondary hover:bg-black/[0.04] hover:text-ink-strong border border-transparent'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <FileCode className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-accent' : 'text-ink-muted'}`} />
                <span className="truncate">{f.path}</span>
              </div>
              <div className="flex lg:hidden lg:group-hover:flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingId(f.id);
                    setEditPath(f.path);
                  }}
                  className="p-0.5 text-[#71717A] hover:text-[#18181B]"
                  title="Rename file"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                {files.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFile(f.id);
                    }}
                    className="p-0.5 text-[#71717A] hover:text-[#B91C1C]"
                    title="Delete file"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
