import { FileText, Trash2, AlignLeft, Eye } from 'lucide-react';
import Badge from './ui/Badge';

export default function DocumentCard({ doc, onView, onSummarize, onDelete }) {
  const sizeKb = Math.max(1, Math.round(doc.file_size_bytes / 1024));

  return (
    <div className="sm-card-interactive p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <Badge tone="neutral">
            <FileText className="h-3 w-3 text-ink-muted" />
            <span className="truncate max-w-[140px]">{doc.subject}</span>
          </Badge>
          {doc.has_summary && <Badge tone="success">Summarized</Badge>}
        </div>

        <h3 className="mt-3.5 text-[14.5px] font-semibold text-ink-strong leading-snug line-clamp-2">
          {doc.title}
        </h3>
        <p className="mt-1 text-[12px] text-ink-muted truncate" title={doc.original_filename}>
          {doc.original_filename}
        </p>

        <div className="mt-3 flex items-center gap-2 text-[11.5px] text-ink-muted tabular-nums">
          <span>
            {doc.page_count} {doc.page_count === 1 ? 'page' : 'pages'}
          </span>
          <span className="text-line-strong">•</span>
          <span>{sizeKb} KB</span>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-line">
        <button
          type="button"
          onClick={() => onView(doc)}
          className="flex-1 h-8 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg text-[12.5px] font-medium bg-canvas border border-line text-ink hover:bg-well hover:text-ink-strong transition-colors cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" />
          View
        </button>
        <button
          type="button"
          onClick={() => onSummarize(doc)}
          className="flex-1 h-8 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg text-[12.5px] font-medium bg-accent-soft border border-accent-border/70 text-accent hover:bg-indigo-100/80 transition-colors cursor-pointer"
        >
          <AlignLeft className="h-3.5 w-3.5" />
          Summarize
        </button>
        <button
          type="button"
          onClick={() => onDelete(doc)}
          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft border border-transparent hover:border-danger-border transition-colors cursor-pointer shrink-0"
          title="Delete document"
          aria-label={`Delete ${doc.title}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
