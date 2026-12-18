import { useState } from "react";
import { Link } from "react-router-dom";
import { Monitor, Moon, Sliders, Sun, User, Volume2 } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { PreferencesQuestionnaireModal } from "../../components/shared/PreferencesQuestionnaireModal";
import { useBecomeArtist, useLogout, useMe } from "../../hooks/useAuth";
import { usePlayerStore } from "../../stores/player.store";
import { useTheme } from "../../hooks/useTheme";

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];
const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function SettingsPage() {
  const { data: user } = useMe();
  const becomeArtistMutation = useBecomeArtist();
  const logoutMutation = useLogout();

  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const { preference, setPreference } = useTheme();

  const [prefsOpen, setPrefsOpen] = useState(false);

  if (!user) return null;

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Settings</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Manage playback defaults, appearance, listening preferences, and account access
        </p>
      </div>

      {/* Appearance */}
      <section className="space-y-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Appearance</h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Choose Light, Dark, or follow your operating system preference
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme preference">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = preference === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPreference(opt.value)}
                className={`flex h-10 items-center justify-center gap-2 rounded-[8px] border text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Audio & Playback Settings */}
      <section className="space-y-5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-[var(--text-primary)]" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Playback</h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-muted)] pb-4">
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">Default playback speed</p>
            <p className="text-xs text-[var(--text-muted)]">Applies to songs and podcast episodes</p>
          </div>
          <div className="flex gap-1.5">
            {SPEED_OPTIONS.map((rate) => (
              <button
                key={rate}
                type="button"
                aria-pressed={playbackRate === rate}
                onClick={() => setPlaybackRate(rate)}
                className={`h-8 rounded-[6px] border px-3 text-xs font-medium ${
                  playbackRate === rate
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">Output volume</p>
            <p className="text-xs text-[var(--text-muted)]">
              {isMuted ? "Muted" : `${Math.round(volume * 100)}%`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Default volume"
              className="w-32 accent-[var(--accent-primary)]"
            />
            <Button size="sm" variant="secondary" onClick={toggleMute}>
              {isMuted ? "Unmute" : "Mute"}
            </Button>
          </div>
        </div>
      </section>

      {/* Discovery & Preferences */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center gap-3">
          <Sliders className="h-4 w-4 text-[var(--text-primary)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Music preferences</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Update your languages, genres, and moods via the 3-step questionnaire
            </p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setPrefsOpen(true)}>
          Update preferences
        </Button>
      </section>

      {/* Account & Role */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-6">
        <div className="flex items-center gap-3">
          <User className="h-4 w-4 text-[var(--text-primary)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Account</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Signed in as {user.username} ({user.role})
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/account"
            className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
          >
            Edit profile
          </Link>
          {user.role !== "artist" ? (
            <Button
              size="sm"
              variant="secondary"
              loading={becomeArtistMutation.isPending}
              onClick={() => becomeArtistMutation.mutate()}
            >
              Switch to Artist
            </Button>
          ) : null}
          <Button size="sm" onClick={() => logoutMutation.mutate()}>
            Sign out
          </Button>
        </div>
      </section>

      <PreferencesQuestionnaireModal
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        initialPreferences={user.preferences}
      />
    </div>
  );
}
