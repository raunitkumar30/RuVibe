import { forwardRef } from "react";

const VARIANT_CLASSES = {
  primary: "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] border border-[var(--accent-primary)]",
  secondary:
    "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]",
  ghost: "bg-transparent text-[var(--text-primary)] border border-transparent hover:bg-[var(--bg-surface-hover)]",
  danger: "bg-red-600 text-white border border-red-600 hover:bg-red-700",
};

const SIZE_CLASSES = {
  sm: "h-8 px-3 text-xs rounded-[6px]",
  md: "h-10 px-4 text-sm rounded-[8px]",
  lg: "h-11 px-5 text-sm rounded-[8px]",
  icon: "h-9 w-9 p-0 rounded-full",
};

export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    className = "",
    disabled = false,
    loading = false,
    type = "button",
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
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </button>
  );
});
