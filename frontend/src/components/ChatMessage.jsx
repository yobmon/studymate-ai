import { useState } from 'react';
import { Check, Copy, BookOpen } from 'lucide-react';

export default function ChatMessage({ message }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[72%] rounded-2xl rounded-br-sm bg-ink-strong text-white px-4 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap shadow-[0_1px_2px_rgba(24,24,27,0.12)]">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start group">
      <div className="max-w-[92%] sm:max-w-[80%] space-y-1.5">
        <div className="flex items-center justify-between gap-3 px-0.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
            <BookOpen className="h-3 w-3 text-accent" />
            StudyMate Tutor
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink-strong transition-opacity cursor-pointer"
            title="Copy response"
            aria-label="Copy response"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-success" />
                <span className="text-success">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <div className="rounded-2xl rounded-tl-sm bg-surface border border-line text-ink-strong px-4 py-3.5 text-[13.5px] leading-relaxed whitespace-pre-wrap shadow-[0_1px_2px_rgba(24,24,27,0.04)]">
          {message.content}
        </div>
      </div>
    </div>
  );
}
