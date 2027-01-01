export function LoadingSkeleton({ rows = 3, className = '' }) {
  const widths = ['w-full', 'w-5/6', 'w-4/6', 'w-11/12', 'w-3/4'];
  return (
    <div className={`space-y-2.5 animate-pulse ${className}`} aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={`h-3.5 bg-line/80 rounded-md ${widths[i % widths.length]}`} />
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="sm-card p-5 animate-pulse space-y-3" aria-hidden="true">
      <div className="flex items-center justify-between">
        <div className="h-3 bg-line rounded w-1/3" />
        <div className="h-8 w-8 bg-well rounded-lg" />
      </div>
      <div className="h-7 bg-line rounded w-1/2" />
      <div className="h-3 bg-well rounded w-2/3" />
    </div>
  );
}
