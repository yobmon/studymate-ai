import { useState } from 'react';
import { ArrowUp } from 'lucide-react';

export default function ChatInput({ onSend, disabled }) {
  const [text, setText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 bg-white border border-[#E6E6E2] focus-within:border-[#1D4ED8] rounded-xl p-2 transition-colors"
    >
      <textarea
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
          }
        }}
        placeholder="Ask any academic question (e.g. 'Explain integration by parts step by step')..."
        className="flex-1 resize-none border-0 bg-transparent px-2.5 py-1.5 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none max-h-36"
        disabled={disabled}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-35 transition-colors shrink-0"
        aria-label="Send message"
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </form>
  );
}
