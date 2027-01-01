export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = false,
}) {
  return (
    <div className="sm-card p-4 sm:p-5 flex flex-col justify-between transition-all duration-150 hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium text-ink-muted leading-snug">{title}</p>
        {Icon && (
          <div
            className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border ${
              accent
                ? 'bg-accent-soft border-accent-border/70 text-accent'
                : 'bg-canvas border-line text-ink-muted'
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.85} />
          </div>
        )}
      </div>
      <div className="mt-3">
        <p className="text-[26px] sm:text-[28px] font-semibold text-ink-strong tracking-tight tabular-nums leading-none">
          {value}
        </p>
        {subtitle && (
          <p className="mt-2 text-[12px] text-ink-muted leading-snug">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
