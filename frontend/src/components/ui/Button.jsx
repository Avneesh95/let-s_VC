import { forwardRef } from "react";
import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary:
    "bg-brand hover:bg-brand-dark text-white shadow-neon-brand border border-transparent",
  secondary:
    "bg-surface hover:bg-elevated text-ink border border-line",
  ghost:
    "bg-transparent hover:bg-muted/70 text-ink border border-transparent",
  danger:
    "bg-danger hover:opacity-90 text-white border border-transparent shadow-sm",
};

const SIZE_CLASSES = {
  sm: "min-h-[36px] px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "min-h-[44px] px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "min-h-[48px] px-6 py-3 text-base rounded-xl gap-2",
  icon: "min-h-[44px] min-w-[44px] p-2.5 rounded-full",
};

export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    type = "button",
    className = "",
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 cursor-pointer select-none active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
});

export default Button;
