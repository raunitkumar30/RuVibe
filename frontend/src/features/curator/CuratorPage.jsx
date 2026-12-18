import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Play, Sliders, Sparkles } from "lucide-react";
import { curatorApi } from "../../api/curator.api";
import { getApiErrorMessage } from "../../api/client";
import { queryKeys } from "../../constants/queryKeys";
import { normalizeTrack } from "../../utils/normalizeTrack";
import { Button } from "../../components/ui/Button";
import { MediaCard } from "../../components/cards/MediaCard";
import { TrackRow } from "../../components/cards/TrackRow";
import { EmptyState } from "../../components/feedback/EmptyState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { PreferencesQuestionnaireModal } from "../../components/shared/PreferencesQuestionnaireModal";
import { useMe } from "../../hooks/useAuth";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { usePlayTrack } from "../../hooks/usePlayTrack";

const MOODS = ["Chill", "Romantic", "Workout", "Focus", "Party", "Upbeat"];
const GENRES = ["Bollywood", "Pop", "Hip-Hop", "Lo-Fi", "Acoustic", "Indie", "Electronic"];
const LANGUAGES = ["Hindi", "Punjabi", "English", "Tamil"];

function toggleList(list, item) {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function CuratorPage() {
  const { data: user } = useMe();
  return <CuratorContent key={user?._id || "anon"} user={user} />;
}

function CuratorContent({ user }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [mood, setMood] = useState(user?.preferences?.moods?.[0] || "Chill");
  const [genres, setGenres] = useState(
    user?.preferences?.genres?.length > 0 ? user.preferences.genres : ["Bollywood"]
  );
  const [languages, setLanguages] = useState(
    user?.preferences?.languages?.length > 0 ? user.preferences.languages : ["Hindi"]
  );
  const [customName, setCustomName] = useState("");
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [generated, setGenerated] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [menuTrack, setMenuTrack] = useState(null);
  const [prefsOpen, setPrefsOpen] = useState(false);

  const { data: savedMixes = [] } = useQuery({
    queryKey: queryKeys.playlists.aiMixes(),
    queryFn: ({ signal }) => curatorApi.getSavedAiMixes(signal),
    enabled: Boolean(user),
    staleTime: 2 * 60 * 1000,
  });

  const generateMutation = useMutation({
    mutationFn: (payload) => curatorApi.generatePlaylist(payload),
    onSuccess: (data) => {
      const tracks = (data?.tracks || []).map(normalizeTrack).filter((t) => t && t.isPlayable);
      setGenerated({
        name: data?.playlist?.name || `${mood || genres[0]} Mix`,
        tracks,
      });
      if (saveToLibrary) {
        queryClient.invalidateQueries({ queryKey: queryKeys.playlists.aiMixes() });
        queryClient.invalidateQueries({ queryKey: queryKeys.playlists.mine() });
      }
    },
  });

  const { data: likedSongs = [] } = useLikedSongs();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  const handleGenerate = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!mood && genres.length === 0) {
      setErrorMsg("Select a mood or at least one genre.");
      return;
    }
    try {
      await generateMutation.mutateAsync({
        mood,
        genres,
        languages,
        name: customName.trim() || undefined,
        saveToLibrary,
      });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, "Failed to generate mix"));
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">AI Music Curator</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Build a custom playlist from your mood, genres, and languages
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setPrefsOpen(true)}>
          <Sliders className="h-3.5 w-3.5" />
          Preferences questionnaire
        </Button>
      </div>

      <form
        onSubmit={handleGenerate}
        className="space-y-5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-6"
      >
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Mood</p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mood === m}
                onClick={() => setMood(m)}
                className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                  mood === m
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Genres</p>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((g) => {
              const active = genres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGenres((prev) => toggleList(prev, g))}
                  className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Languages</p>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => {
              const active = languages.includes(l);
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLanguages((prev) => toggleList(prev, l))}
                  className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  }`}
                >
                  {l}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Optional mix name (e.g. Evening Lo-Fi)"
            aria-label="Mix name"
            className="h-10 flex-1 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={saveToLibrary}
              onChange={(e) => setSaveToLibrary(e.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            Save to library
          </label>

          <Button type="submit" loading={generateMutation.isPending}>
            <Sparkles className="h-4 w-4" />
            Generate mix
          </Button>
        </div>

        {errorMsg ? <p className="text-xs text-red-600">{errorMsg}</p> : null}
      </form>

      {generated ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">{generated.name}</h2>
            <Button
              size="sm"
              disabled={generated.tracks.length === 0}
              onClick={() =>
                generated.tracks[0] &&
                handlePlayTrack(generated.tracks[0], generated.tracks)
              }
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Play all
            </Button>
          </div>

          {generated.tracks.length === 0 ? (
            <EmptyState
              title="No playable matches found"
              description="Try combining another mood or genre."
            />
          ) : (
            <div className="border-t border-[var(--border-subtle)]">
              {generated.tracks.map((track, idx) => {
                const active =
                  currentTrack && String(currentTrack._id) === String(track._id);
                const liked = likedSet.has(String(track._id));
                return (
                  <TrackRow
                    key={track._id}
                    index={idx + 1}
                    track={track}
                    isActive={Boolean(active)}
                    isPlaying={Boolean(active && isPlaying)}
                    isLiked={liked}
                    onPlay={(t) => handlePlayTrack(t, generated.tracks)}
                    onToggleLike={
                      user
                        ? (t) => toggleLikeMutation.mutate({ track: t, liked: !liked })
                        : undefined
                    }
                    onMore={(t) => setMenuTrack(t)}
                  />
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {savedMixes.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Your saved AI mixes</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {savedMixes.map((mix) => (
              <MediaCard
                key={mix._id}
                title={mix.name}
                subtitle={`${mix.musics?.length || 0} tracks`}
                coverArt={mix.coverArt || mix.musics?.[0]?.coverArt}
                onClick={() => navigate(`/playlists/${mix._id}`)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <TrackContextMenuModal track={menuTrack} onClose={() => setMenuTrack(null)} />
      <PreferencesQuestionnaireModal
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        initialPreferences={user?.preferences}
      />
    </div>
  );
}
