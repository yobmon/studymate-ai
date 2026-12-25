export default function ChatMessage({ message }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[82%] sm:max-w-[72%] rounded-xl rounded-br-xs bg-[#18181B] text-white px-4 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[88%] sm:max-w-[78%] space-y-1.5">
        <span className="text-[11px] font-medium text-[#71717A] uppercase tracking-wider px-0.5">
          StudyMate Tutor
        </span>
        <div className="rounded-xl rounded-tl-xs bg-white border border-[#E6E6E2] text-[#18181B] px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    </div>
  );
}
