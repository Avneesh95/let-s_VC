export function Tooltip({ content, position = "top", children, className = "" }) {
  if (!content) return children;
  const posClass =
    position === "bottom"
      ? "top-full mt-2 left-1/2 -translate-x-1/2"
      : "bottom-full mb-2 left-1/2 -translate-x-1/2";

  return (
    <span className={`relative group/tip inline-flex ${className}`}>
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute ${posClass} z-50 whitespace-nowrap rounded-lg bg-elevated text-ink border border-line px-2 py-1 text-[11px] font-medium shadow-md opacity-0 scale-95 transition-all duration-150 group-hover/tip:opacity-100 group-hover/tip:scale-100 group-focus-within/tip:opacity-100 group-focus-within/tip:scale-100 hidden sm:inline-block`}
      >
        {content}
      </span>
    </span>
  );
}

export default Tooltip;
