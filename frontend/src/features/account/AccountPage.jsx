import { useState } from "react";
import { Link } from "react-router-dom";
import { Mic2, Save, User } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import {
  useBecomeArtist,
  useLogout,
  useMe,
  useUpdatePreferences,
  useUpdateProfile,
} from "../../hooks/useAuth";
import { getApiErrorMessage } from "../../api/client";

const LANGUAGE_OPTIONS = ["Hindi", "Punjabi", "English", "Tamil", "Telugu", "Indie"];
const GENRE_OPTIONS = ["Bollywood", "Pop", "Hip-Hop", "Lo-Fi", "Acoustic", "Electronic", "Rock"];
const MOOD_OPTIONS = ["Chill", "Romantic", "Energetic", "Workout", "Focus", "Party"];

function toggleItem(list, item) {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function AccountPage() {
  const { data: user, isLoading } = useMe();
  if (isLoading || !user) return null;
  return <AccountContent key={user._id} user={user} />;
}

function AccountContent({ user }) {
  const updateProfileMutation = useUpdateProfile();
  const updatePrefsMutation = useUpdatePreferences();
  const becomeArtistMutation = useBecomeArtist();
  const logoutMutation = useLogout();

  const [username, setUsername] = useState(user.username || "");
  const [languages, setLanguages] = useState(user.preferences?.languages || []);
  const [genres, setGenres] = useState(user.preferences?.genres || []);
  const [moods, setMoods] = useState(user.preferences?.moods || []);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setFeedback("");
    setErrorMsg("");
    try {
      await updateProfileMutation.mutateAsync({ username: username.trim() });
      setFeedback("Profile updated.");
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, "Failed to update profile"));
    }
  };

  const handleSavePreferences = async () => {
    setFeedback("");
    setErrorMsg("");
    try {
      await updatePrefsMutation.mutateAsync({ languages, genres, moods });
      setFeedback("Listening preferences saved.");
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, "Failed to save preferences"));
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-primary)] text-lg font-bold text-[var(--accent-on-primary)]">
            {user.username?.charAt(0)?.toUpperCase() || <User className="h-6 w-6" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">{user.username}</h1>
              <Badge variant={user.role === "artist" ? "ink" : "outline"}>
                {user.role === "artist" ? "Artist" : "Listener"}
              </Badge>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">{user.email}</p>
          </div>
        </div>

        <Button variant="secondary" onClick={() => logoutMutation.mutate()}>
          Sign out
        </Button>
      </div>

      {feedback ? (
        <div className="rounded-[8px] border border-[var(--border-ink)] bg-[var(--bg-surface-hover)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)]">
          {feedback}
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-[8px] border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {/* Profile */}
      <section className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Profile</h2>
        <form onSubmit={handleSaveProfile} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="acc-username" className="block text-xs font-medium text-[var(--text-secondary)]">
              Display name
            </label>
            <input
              id="acc-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
          <Button type="submit" loading={updateProfileMutation.isPending}>
            <Save className="h-4 w-4" />
            Save profile
          </Button>
        </form>
      </section>

      {/* Listening Preferences */}
      <section className="space-y-5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Music preferences</h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Used for personalized mixes and AI Music Curator recommendations.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Languages</p>
          <div className="flex flex-wrap gap-2">
            {LANGUAGE_OPTIONS.map((lang) => {
              const active = languages.includes(lang);
              return (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLanguages((prev) => toggleItem(prev, lang))}
                  className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Genres</p>
          <div className="flex flex-wrap gap-2">
            {GENRE_OPTIONS.map((genre) => {
              const active = genres.includes(genre);
              return (
                <button
                  key={genre}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGenres((prev) => toggleItem(prev, genre))}
                  className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Moods</p>
          <div className="flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((mood) => {
              const active = moods.includes(mood);
              return (
                <button
                  key={mood}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMoods((prev) => toggleItem(prev, mood))}
                  className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>
        </div>

        <Button onClick={handleSavePreferences} loading={updatePrefsMutation.isPending}>
          Save preferences
        </Button>
      </section>

      {/* Artist Mode */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-6">
        <div className="flex items-center gap-3">
          <Mic2 className="h-5 w-5 text-[var(--text-primary)]" />
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Creator & Artist Studio</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {user.role === "artist"
                ? "Upload tracks, create albums, and track analytics."
                : "Upgrade your account to upload original music and albums."}
            </p>
          </div>
        </div>

        {user.role === "artist" ? (
          <Link
            to="/studio"
            className="inline-flex h-9 items-center rounded-[8px] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-primary-hover)]"
          >
            Open Artist Studio
          </Link>
        ) : (
          <Button
            variant="secondary"
            loading={becomeArtistMutation.isPending}
            onClick={() => becomeArtistMutation.mutate()}
          >
            Switch to Artist
          </Button>
        )}
      </section>
    </div>
  );
}
