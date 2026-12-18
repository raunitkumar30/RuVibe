import { Volume2, VolumeX } from "lucide-react";

export function VolumeControls({ volume, isMuted, onToggleMute, onSetVolume }) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted ? "Unmute" : "Mute"}
        className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-active-hover)] hover:text-[var(--text-primary)]"
      >
        {isMuted || volume === 0 ? (
          <VolumeX className="h-4 w-4" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={isMuted ? 0 : volume}
        onChange={(e) => onSetVolume(Number(e.target.value))}
        aria-label="Volume"
        className="w-16 accent-[var(--accent-primary)]"
      />
    </div>
  );
}
