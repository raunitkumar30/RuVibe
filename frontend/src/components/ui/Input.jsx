import { forwardRef } from "react";
import { X } from "lucide-react";

export const Input = forwardRef(function Input(
  {
    leftIcon = null,
    onClear = null,
    value,
    className = "",
    containerClassName = "",
    ...props
  },
  ref
) {
  const showClear = typeof onClear === "function" && Boolean(value);

  return (
    <div
      className={`relative flex items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] focus-within:border-[var(--accent-primary)] ${containerClassName}`}
    >
      {leftIcon ? (
        <span className="pointer-events-none pl-3 text-[var(--text-muted)]">{leftIcon}</span>
      ) : null}
      <input
        ref={ref}
        value={value}
        className={`h-10 w-full bg-transparent px-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none ${
          leftIcon ? "pl-2" : ""
        } ${showClear ? "pr-9" : ""} ${className}`}
        {...props}
      />
      {showClear ? (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear input"
          className="absolute right-2 rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-skeleton)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
});
