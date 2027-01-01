export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8 px-4' : 'py-12 px-6'
      } ${className}`}
    >
      {Icon && (
        <div className="h-11 w-11 rounded-xl bg-well border border-line flex items-center justify-center text-ink-muted mb-3">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </div>
      )}
      <h3 className="text-[14.5px] font-semibold text-ink-strong">{title}</h3>
      {description && (
        <p className="mt-1 text-[13px] text-ink-muted max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
