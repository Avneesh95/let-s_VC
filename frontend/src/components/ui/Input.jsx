import { forwardRef } from "react";

export const Input = forwardRef(function Input(
  { label, error, leftIcon, rightSlot, className = "", inputClassName = "", id, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-inkmuted uppercase tracking-wide mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-inkmuted flex items-center">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full min-h-[44px] rounded-xl border bg-surface text-base sm:text-sm text-ink placeholder:text-inkmuted/70 transition-colors focus:outline-none focus:ring-2 ${
            leftIcon ? "pl-10" : "pl-3.5"
          } ${rightSlot ? "pr-11" : "pr-3.5"} py-2.5 ${
            error
              ? "border-danger/60 focus:ring-danger/40"
              : "border-line focus:border-brand focus:ring-brand/30"
          } ${inputClassName}`}
          aria-invalid={!!error}
          {...props}
        />
        {rightSlot && (
          <span className="absolute right-2 flex items-center">{rightSlot}</span>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

export default Input;
