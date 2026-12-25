import { FileText, Trash2, AlignLeft, Eye } from 'lucide-react';

export default function DocumentCard({ doc, onView, onSummarize, onDelete }) {
  const sizeKb = Math.max(1, Math.round(doc.file_size_bytes / 1024));

  return (
    <div className="bg-white rounded-xl border border-[#E6E6E2] p-4 flex flex-col justify-between gap-4 hover:border-[#D4D4CE] transition-colors">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#52525B] bg-[#F1F1EE] px-2 py-0.5 rounded-md">
            <FileText className="h-3 w-3 text-[#71717A]" />
            {doc.subject}
          </span>
          {doc.has_summary && (
            <span className="text-[11px] font-medium text-[#15803D] bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md">
              Summarized
            </span>
          )}
        </div>
        <h3 className="mt-3 text-[14.5px] font-semibold text-[#18181B] leading-snug line-clamp-2">
          {doc.title}
        </h3>
        <p className="mt-1 text-[12px] text-[#71717A] truncate">{doc.original_filename}</p>
        <p className="mt-2 text-[11.5px] text-[#71717A] tabular-nums">
          {doc.page_count} {doc.page_count === 1 ? 'page' : 'pages'} · {sizeKb} KB
        </p>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-[#E6E6E2]">
        <button
          onClick={() => onView(doc)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#F7F7F5] text-[#3F3F46] hover:bg-[#EFEFEB] transition-colors"
        >
          <Eye className="h-3.5 w-3.5" />
          View
        </button>
        <button
          onClick={() => onSummarize(doc)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#EFF6FF] text-[#1D4ED8] hover:bg-blue-100/80 transition-colors"
        >
          <AlignLeft className="h-3.5 w-3.5" />
          Summarize
        </button>
        <button
          onClick={() => onDelete(doc)}
          className="p-1.5 rounded-lg text-[#71717A] hover:text-[#B91C1C] hover:bg-red-50 transition-colors"
          title="Delete document"
          aria-label={`Delete ${doc.title}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
