import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-accent text-white hover:bg-accent-hover border border-transparent shadow-[0_1px_2px_rgba(37,78,219,0.2)]',
  secondary:
    'bg-white text-ink-strong border border-line hover:bg-canvas hover:border-line-strong',
  subtle:
    'bg-canvas text-ink-strong border border-line hover:bg-well hover:border-line-strong',
  soft:
    'bg-accent-soft text-accent border border-accent-border/70 hover:bg-indigo-100/80',
  success:
    'bg-success text-white border border-transparent hover:bg-emerald-800 shadow-[0_1px_2px_rgba(21,128,61,0.2)]',
  danger:
    'bg-danger-soft text-danger border border-danger-border hover:bg-red-100/80',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-black/[0.04] hover:text-ink-strong',
};

const SIZES = {
  xs: 'h-7 px-2.5 text-[11.5px] rounded-md gap-1',
  sm: 'h-8 px-3 text-[12.5px] rounded-lg gap-1.5',
  md: 'h-9.5 px-4 text-[13px] rounded-lg gap-1.5',
  lg: 'h-10.5 px-5 text-[13.5px] rounded-xl gap-2',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/35 focus-visible:ring-offset-1 disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
