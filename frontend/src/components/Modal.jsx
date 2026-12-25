import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35">
      <div className={`bg-white rounded-xl shadow-xl border border-[#E6E6E2] w-full ${maxWidth} max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E6E6E2]">
          <h3 className="text-[15px] font-semibold text-[#18181B]">{title}</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[#71717A] hover:text-[#18181B] hover:bg-[#F7F7F5]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
