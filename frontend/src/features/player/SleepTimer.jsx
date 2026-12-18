import { Timer } from "lucide-react";

const SLEEP_OPTIONS = [
  { label: "Off", minutes: 0 },
  { label: "15m", minutes: 15 },
  { label: "30m", minutes: 30 },
  { label: "60m", minutes: 60 },
];

export function SleepTimer({ sleepTimerEndsAt, onSelectMinutes }) {
  return (
    <div className="flex items-center gap-1">
      <Timer className="h-3.5 w-3.5 text-[var(--text-muted)]" />
      {SLEEP_OPTIONS.map((opt) => (
        <button
          key={opt.label}
          type="button"
          onClick={() => onSelectMinutes(opt.minutes)}
          className={`rounded-[6px] px-2 py-1 font-medium ${
            (opt.minutes === 0 && !sleepTimerEndsAt) ||
            (opt.minutes > 0 && sleepTimerEndsAt)
              ? "border border-[var(--border-strong)] text-[var(--text-primary)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
