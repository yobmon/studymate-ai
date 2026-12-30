import { Terminal, Trash2 } from 'lucide-react';

export default function ConsolePanel({ logs, onClear }) {
  return (
    <div className="h-full flex flex-col bg-white border-t border-[#E6E6E2]">
      <div className="px-3 py-1.5 bg-[#F7F7F5] border-b border-[#E6E6E2] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Terminal className="h-3.5 w-3.5 text-[#71717A]" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
            Console
          </span>
          {logs.length > 0 && (
            <span className="text-[11px] px-1.5 py-0.2 rounded bg-[#E6E6E2] text-[#3F3F46] tabular-nums">
              {logs.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] hover:text-[#18181B]"
        >
          <Trash2 className="h-3 w-3" />
          Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 font-mono text-[12px] space-y-1">
        {logs.length === 0 ? (
          <p className="text-[#A1A1AA] text-[11.5px]">No console output yet.</p>
        ) : (
          logs.map((entry) => {
            const color =
              entry.type === 'error'
                ? 'text-[#B91C1C] bg-red-50/70'
                : entry.type === 'warn'
                ? 'text-[#B45309] bg-amber-50/70'
                : entry.type === 'agent'
                ? 'text-[#1D4ED8] bg-[#EFF6FF]'
                : 'text-[#3F3F46]';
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
