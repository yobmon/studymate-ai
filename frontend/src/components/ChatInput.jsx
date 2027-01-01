import { useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export default function ChatInput({ onSend, disabled }) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);

  const resize = (el) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 bg-surface border border-line hover:border-line-strong focus-within:border-accent focus-within:ring-[3px] focus-within:ring-accent/12 rounded-xl p-2 transition-all"
    >
      <textarea
        ref={textareaRef}
        rows={1}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          resize(e.target);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
          }
        }}
        placeholder="Ask any academic question (e.g. 'Explain integration by parts step by step')..."
        className="flex-1 resize-none border-0 bg-transparent px-2.5 py-1.5 text-[13.5px] text-ink-strong placeholder:text-ink-subtle focus:outline-none max-h-36 leading-relaxed"
        disabled={disabled}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="inline-flex items-center justify-center h-9 w-9 rounded-lg bg-accent text-white hover:bg-accent-hover disabled:opacity-35 disabled:pointer-events-none transition-colors shrink-0 cursor-pointer"
        aria-label="Send message"
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </form>
  );
}
