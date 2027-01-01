import { useState } from 'react';
import { ArrowUp, Bot, MessageSquare, Check, Loader2 } from 'lucide-react';

export default function AIAssistant({
  mode,
  onModeChange,
  aiProvider,
  onProviderChange,
  messages,
  sending,
  agentLogs,
  onSendChat,
  onSendAgent,
  onApplyToEditor,
}) {
  const [input, setInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput('');
    if (mode === 'chat') {
      onSendChat(trimmed);
    } else {
      onSendAgent(trimmed);
    }
  };

  return (
    <div className="h-full flex flex-col bg-surface border-l border-line">
      {/* Mode Switch Header */}
      <div className="p-3 border-b border-line space-y-2.5 bg-surface-subtle">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-lg bg-well p-0.5 border border-line">
            <button
              type="button"
              onClick={() => onModeChange('chat')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                mode === 'chat'
                  ? 'bg-surface text-ink-strong shadow-[0_1px_2px_rgba(24,24,27,0.06)]'
                  : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Chat Mode
            </button>
            <button
              type="button"
              onClick={() => onModeChange('agent')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                mode === 'agent'
                  ? 'bg-accent text-white shadow-[0_1px_2px_rgba(37,78,219,0.2)]'
                  : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              Agent Mode
            </button>
          </div>

          <select
            value={aiProvider}
            onChange={(e) => onProviderChange(e.target.value)}
            className="sm-select-compact"
            aria-label="AI model"
          >
            <option value="gemini">Gemini</option>
            <option value="ollama">Ollama (qwen3)</option>
          </select>
        </div>

        <div
          className={`px-2.5 py-1.5 rounded-lg text-[11.5px] border ${
            mode === 'agent'
              ? 'bg-accent-soft border-accent-border/70 text-accent-deep'
              : 'bg-surface border-line text-ink-secondary'
          }`}
        >
          {mode === 'agent'
            ? 'Agent Mode: AI can create and edit your project files directly.'
            : 'Chat Mode: Tutor explains and suggests code without editing files.'}
        </div>
      </div>

      {/* Messages & Agent Activity */}
      <div className="flex-1 overflow-y-auto sm-scroll p-3.5 space-y-3 bg-canvas/45">
        {messages.length === 0 ? (
          <div className="py-10 text-center px-3">
            <p className="text-[13px] font-medium text-ink-strong">
              {mode === 'agent' ? 'Describe what you want to build' : 'Ask your programming tutor'}
            </p>
            <p className="mt-1 text-[12px] text-ink-muted">
              {mode === 'agent'
                ? 'e.g. "Create a simple calculator" or "Add a dark mode toggle"'
                : 'e.g. "Explain how event listeners work" or "Why is my button not clicking?"'}
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'space-y-1.5'}>
              {m.role === 'user' ? (
                <div className="max-w-[88%] rounded-xl rounded-br-sm bg-ink-strong text-white px-3 py-2 text-[12.5px] leading-relaxed whitespace-pre-wrap">
                  {m.content}
                </div>
              ) : (
                <div
                  className={`rounded-xl rounded-tl-sm p-3 text-[12.5px] leading-relaxed space-y-2.5 border ${
                    m.isError
                      ? 'bg-warning-soft border-warning-border text-amber-900'
                      : 'bg-surface border-line text-ink-strong'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.content}</div>

                  {m.isError && aiProvider === 'gemini' && (
                    <button
                      type="button"
                      onClick={() => onProviderChange('ollama')}
                      className="inline-flex items-center px-2.5 py-1 rounded-md bg-surface border border-warning-border text-[11.5px] font-medium text-ink-strong hover:bg-amber-100/60 cursor-pointer"
                    >
                      Switch to Ollama (qwen3)
                    </button>
                  )}

                  {m.changedFiles?.length > 0 && (
                    <div className="text-[11px] text-success bg-success-soft border border-success-border px-2.5 py-1.5 rounded-md">
                      Updated: {m.changedFiles.join(', ')}
                    </div>
                  )}

                  {m.suggestedCode && (
                    <div className="border border-line rounded-lg overflow-hidden">
                      <div className="px-2.5 py-1.5 bg-canvas border-b border-line flex items-center justify-between">
                        <span className="text-[11px] font-mono text-ink-secondary">
                          {m.suggestedFile || 'Suggested code'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onApplyToEditor(m.suggestedFile, m.suggestedCode)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-accent text-white text-[11px] font-medium hover:bg-accent-hover cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          Apply to Editor
                        </button>
                      </div>
                      <pre className="p-2.5 text-[11px] font-mono bg-canvas/60 text-ink overflow-x-auto max-h-40">
                        {m.suggestedCode}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="rounded-lg bg-surface border border-line p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-[12px] font-medium text-accent">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{mode === 'agent' ? 'Agent working...' : 'Tutor thinking...'}</span>
            </div>
            {mode === 'agent' && agentLogs.length > 0 && (
              <div className="text-[11px] font-mono text-ink-muted space-y-0.5">
                {agentLogs.map((line, i) => (
                  <div key={i}>• {line}</div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-2.5 border-t border-line bg-surface">
        <div className="flex items-end gap-2 border border-line focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/12 rounded-lg p-1.5 transition-all">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder={
              mode === 'agent'
                ? 'Tell the agent what to build or fix...'
                : 'Ask a coding question...'
            }
            disabled={sending}
            className="flex-1 resize-none border-0 bg-transparent px-2 py-1 text-[12.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="h-8 w-8 rounded-lg bg-accent text-white flex items-center justify-center hover:bg-accent-hover disabled:opacity-35 transition-colors shrink-0 cursor-pointer"
            aria-label="Send"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
