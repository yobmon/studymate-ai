import { Terminal, Trash2 } from 'lucide-react';

export default function ConsolePanel({ logs, onClear }) {
  return (
    <div className="h-full flex flex-col bg-surface border-t border-line">
      <div className="px-3 py-1.5 bg-canvas border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Terminal className="h-3.5 w-3.5 text-ink-muted" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Console
          </span>
          {logs.length > 0 && (
            <span className="text-[11px] px-1.5 rounded bg-line text-ink tabular-nums">
              {logs.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink-strong cursor-pointer"
        >
          <Trash2 className="h-3 w-3" />
          Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto sm-scroll p-2.5 font-mono text-[12px] space-y-1">
        {logs.length === 0 ? (
          <p className="text-ink-subtle text-[11.5px]">No console output yet.</p>
        ) : (
          logs.map((entry) => {
            const color =
              entry.type === 'error'
                ? 'text-danger bg-danger-soft/80'
                : entry.type === 'warn'
                ? 'text-warning bg-warning-soft/80'
                : entry.type === 'agent'
                ? 'text-accent bg-accent-soft'
                : 'text-ink';
            return (
              <div key={entry.id} className={`px-2 py-1 rounded ${color} break-words`}>
                <span className="opacity-60 mr-2">[{entry.type}]</span>
                <span>{entry.message}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
