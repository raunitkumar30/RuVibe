import { Link } from "react-router-dom";
import { RuVibeLogo } from "../../components/ui/RuVibeLogo";

export const AUTH_INPUT_CLASS =
  "mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none";

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-sidebar)] px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-[var(--border-ink)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]"
        >
          <RuVibeLogo className="h-8 w-8 rounded-lg" />
          RuVibe
        </Link>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{title}</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export function AuthAlert({ variant = "error", message }) {
  if (!message) return null;
  const styles =
    variant === "success"
      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
      : variant === "info"
      ? "border-[var(--border-strong)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
      : "border-red-300 bg-red-50 text-red-700";

  return <div className={`rounded-lg border px-3 py-2 text-xs ${styles}`}>{message}</div>;
}
