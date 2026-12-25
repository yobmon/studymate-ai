export default function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="bg-white rounded-xl border border-[#E6E6E2] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] font-medium text-[#71717A]">{title}</p>
        {Icon && <Icon className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />}
      </div>
      <p className="mt-2 text-2xl sm:text-[28px] font-semibold text-[#18181B] tracking-tight tabular-nums leading-none">
        {value}
      </p>
      {subtitle && <p className="mt-2 text-[12px] text-[#71717A]">{subtitle}</p>}
    </div>
  );
}
