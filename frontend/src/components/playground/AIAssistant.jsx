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
    <div className="h-full flex flex-col bg-white border-l border-[#E6E6E2]">
      {/* Mode Switch Header */}
      <div className="p-3 border-b border-[#E6E6E2] space-y-2.5 bg-[#F7F7F5]">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-lg bg-[#EFEFEB] p-0.5 border border-[#E6E6E2]">
            <button
              type="button"
              onClick={() => onModeChange('chat')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors ${
                mode === 'chat'
                  ? 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Chat Mode
            </button>
            <button
              type="button"
              onClick={() => onModeChange('agent')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors ${
                mode === 'agent'
                  ? 'bg-[#1D4ED8] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              Agent Mode
            </button>
          </div>

          <select
            value={aiProvider}
            onChange={(e) => onProviderChange(e.target.value)}
            className="text-[11.5px] rounded-md border border-[#E6E6E2] bg-white px-2 py-1 font-medium text-[#18181B]"
          >
            <option value="gemini">Gemini</option>
            <option value="ollama">Ollama (qwen3)</option>
          </select>
        </div>

        <div
          className={`px-2.5 py-1.5 rounded-lg text-[11.5px] border ${
            mode === 'agent'
              ? 'bg-[#EFF6FF] border-[#1D4ED8]/25 text-[#1E40AF]'
              : 'bg-white border-[#E6E6E2] text-[#52525B]'
          }`}
        >
          {mode === 'agent'
            ? 'Agent Mode: AI can create and edit your project files directly.'
            : 'Chat Mode: Tutor explains and suggests code without editing files.'}
        </div>
      </div>

      {/* Messages & Agent Activity */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F7F7F5]/40">
        {messages.length === 0 ? (
          <div className="py-10 text-center px-3">
            <p className="text-[13px] font-medium text-[#18181B]">
              {mode === 'agent' ? 'Describe what you want to build' : 'Ask your programming tutor'}
            </p>
            <p className="mt-1 text-[12px] text-[#71717A]">
              {mode === 'agent'
                ? 'e.g. "Create a simple calculator" or "Add a dark mode toggle"'
                : 'e.g. "Explain how event listeners work" or "Why is my button not clicking?"'}
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'space-y-1.5'}>
              {m.role === 'user' ? (
                <div className="max-w-[88%] rounded-xl rounded-br-xs bg-[#18181B] text-white px-3 py-2 text-[12.5px] leading-relaxed whitespace-pre-wrap">
                  {m.content}
                </div>
              ) : (
                <div
                  className={`rounded-xl rounded-tl-xs p-3 text-[12.5px] leading-relaxed space-y-2.5 border ${
                    m.isError
                      ? 'bg-amber-50 border-amber-200 text-[#92400E]'
                      : 'bg-white border-[#E6E6E2] text-[#18181B]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.content}</div>

                  {m.isError && aiProvider === 'gemini' && (
                    <button
                      type="button"
                      onClick={() => onProviderChange('ollama')}
                      className="inline-flex items-center px-2.5 py-1 rounded-md bg-white border border-amber-300 text-[11.5px] font-medium text-[#18181B] hover:bg-amber-100/60"
                    >
                      Switch to Ollama (qwen3)
                    </button>
                  )}

                  {m.changedFiles?.length > 0 && (
                    <div className="text-[11px] text-[#15803D] bg-emerald-50 border border-emerald-200/70 px-2.5 py-1.5 rounded-md">
                      Updated: {m.changedFiles.join(', ')}
                    </div>
                  )}

                  {m.suggestedCode && (
                    <div className="border border-[#E6E6E2] rounded-lg overflow-hidden">
                      <div className="px-2.5 py-1.5 bg-[#F7F7F5] border-b border-[#E6E6E2] flex items-center justify-between">
                        <span className="text-[11px] font-mono text-[#52525B]">
                          {m.suggestedFile || 'Suggested code'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onApplyToEditor(m.suggestedFile, m.suggestedCode)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[11px] font-medium hover:bg-[#1E40AF]"
                        >
                          <Check className="h-3 w-3" />
                          Apply to Editor
                        </button>
                      </div>
                      <pre className="p-2.5 text-[11px] font-mono bg-[#F7F7F5]/60 text-[#3F3F46] overflow-x-auto max-h-40">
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
          <div className="rounded-lg bg-white border border-[#E6E6E2] p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-[12px] font-medium text-[#1D4ED8]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{mode === 'agent' ? 'Agent working...' : 'Tutor thinking...'}</span>
            </div>
            {mode === 'agent' && agentLogs.length > 0 && (
              <div className="text-[11px] font-mono text-[#71717A] space-y-0.5">
                {agentLogs.map((line, i) => (
                  <div key={i}>• {line}</div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-2.5 border-t border-[#E6E6E2] bg-white">
        <div className="flex items-end gap-2 border border-[#E6E6E2] focus-within:border-[#1D4ED8] rounded-lg p-1.5">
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
            className="h-8 w-8 rounded-md bg-[#1D4ED8] text-white flex items-center justify-center hover:bg-[#1E40AF] disabled:opacity-35 shrink-0"
            aria-label="Send"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
