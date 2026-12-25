export function LoadingSkeleton({ rows = 3, className = '' }) {
  const widths = ['w-full', 'w-5/6', 'w-4/6', 'w-11/12', 'w-3/4'];
  return (
    <div className={`space-y-2.5 animate-pulse ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={`h-3.5 bg-[#E6E6E2]/70 rounded-md ${widths[i % widths.length]}`} />
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-[#E6E6E2] p-5 animate-pulse space-y-3">
      <div className="h-3 bg-[#E6E6E2] rounded w-1/3" />
      <div className="h-7 bg-[#E6E6E2] rounded w-1/2" />
      <div className="h-3 bg-[#F1F1EE] rounded w-2/3" />
    </div>
  );
}
