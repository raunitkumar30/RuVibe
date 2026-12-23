import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ListMusic, Plus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { SortFilterBar } from "../../components/ui/SortFilterBar";
import { MediaCard } from "../../components/cards/MediaCard";
import { MediaCardSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { PlaylistContextMenu } from "../../components/shared/PlaylistContextMenu";
import { useCreatePlaylist, useLibrary, useMyPlaylists } from "../../hooks/usePlaylists";
import { useCuratedPlaylists } from "../../hooks/useDiscovery";
import { useMe } from "../../hooks/useAuth";
import { usePlayTrack } from "../../hooks/usePlayTrack";
import { discoveryApi } from "../../api/discovery.api";
import { normalizeTrack } from "../../utils/normalizeTrack";
import { getApiErrorMessage } from "../../api/client";

const createSchema = z.object({
  name: z.string().min(1, "Playlist name is required").max(120),
  description: z.string().max(400).optional(),
});

export function PlaylistsPage() {
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);
  const [serverError, setServerError] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [menuPlaylist, setMenuPlaylist] = useState(null);

  const { data: user } = useMe();
  const {
    data: myPlaylists = [],
    isLoading,
    isError,
    refetch,
  } = useMyPlaylists();
  const { data: libraryData } = useLibrary();
  const { data: curatedPlaylists = [], isLoading: curatedLoading } = useCuratedPlaylists({
    summary: true,
  });
  const createMutation = useCreatePlaylist();
  const { handlePlayTrack } = usePlayTrack();

  const handlePlayCurated = async (playlist) => {
    let tracks = playlist.musics || [];
    if (tracks.length === 0 && (playlist.slug || playlist._id)) {
      const full = await discoveryApi.getCuratedPlaylistBySlug(playlist.slug || playlist._id);
      tracks = Array.isArray(full?.musics)
        ? full.musics.map(normalizeTrack).filter(Boolean)
        : [];
    }
    const playable = tracks.filter((t) => t.isPlayable !== false);
    if (playable.length > 0) {
      handlePlayTrack(playable[0], playable);
    }
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(createSchema) });

  const onCreate = async (values) => {
    setServerError("");
    try {
      const created = await createMutation.mutateAsync(values);
      reset();
      setCreateOpen(false);
      if (created?._id) {
        navigate(`/playlists/${created._id}`);
      }
    } catch (err) {
      setServerError(getApiErrorMessage(err, "Failed to create playlist"));
    }
  };

  const savedPlaylists = libraryData?.savedPlaylists || [];
  const sortedMyPlaylists = useMemo(() => {
    const copy = [...myPlaylists];
    if (sortBy === "alpha") {
      copy.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    } else if (sortBy === "tracks") {
      copy.sort((a, b) => (b.musics?.length || 0) - (a.musics?.length || 0));
    }
    return copy;
  }, [myPlaylists, sortBy]);

  const handleOpenCreate = () => {
    if (!user) {
      navigate("/login", {
        state: {
          from: "/playlists",
          message: "Sign in required to create a playlist.",
        },
      });
      return;
    }
    setCreateOpen(true);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Playlists</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Your personal playlists and saved curated collections
          </p>
        </div>

        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          New playlist
        </Button>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Your playlists</h2>
          {myPlaylists.length > 0 ? (
            <SortFilterBar
              activeSort={sortBy}
              onSortChange={setSortBy}
              sortOptions={[
                { label: "Recent", value: "recent" },
                { label: "Name (A–Z)", value: "alpha" },
                { label: "Most tracks", value: "tracks" },
              ]}
            />
          ) : null}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <ErrorState title="Could not load playlists" onRetry={refetch} />
        ) : myPlaylists.length === 0 ? (
          <EmptyState
            icon={<ListMusic className="h-8 w-8" />}
            title="No playlists yet"
            description="Create a playlist to organize your favourite tracks."
            actionLabel="Create playlist"
            onAction={handleOpenCreate}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {sortedMyPlaylists.map((pl) => (
              <MediaCard
                key={pl._id}
                title={pl.name}
                subtitle={`${pl.musics?.length || 0} tracks`}
                coverArt={pl.coverArt}
                coverImages={pl.coverImages || pl.musics?.map((m) => m.coverArt).filter(Boolean)}
                onClick={() => navigate(`/playlists/${pl._id}`)}
                onPlay={
                  pl.musics?.length > 0
                    ? () => handlePlayTrack(pl.musics[0], pl.musics)
                    : undefined
                }
                onMore={() => setMenuPlaylist(pl)}
              />
            ))}
          </div>
        )}
      </section>

      {savedPlaylists.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Saved curated playlists</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {savedPlaylists.map((pl) => (
              <MediaCard
                key={pl._id || pl.slug}
                title={pl.name}
                subtitle="Saved playlist"
                coverArt={pl.coverArt}
                coverImages={pl.coverImages || pl.musics?.map((m) => m.coverArt).filter(Boolean)}
                onClick={() => navigate(`/playlists/${pl.slug || pl._id}`)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {curatedLoading || curatedPlaylists.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            {user ? "Curated playlists" : "All curated playlists"}
          </h2>
          {curatedLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <MediaCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {curatedPlaylists.map((pl) => {
                const count = pl.trackCount ?? pl.musics?.length ?? 0;
                const canPlay =
                  pl.musics?.some((t) => t.isPlayable !== false) ||
                  (pl.musics?.length === 0 && count > 0);
                return (
                  <MediaCard
                    key={pl._id || pl.slug}
                    title={pl.name}
                    subtitle={count > 0 ? `Curated playlist · ${count} tracks` : "Curated playlist"}
                    coverArt={pl.coverArt || pl.musics?.[0]?.coverArt}
                    coverImages={pl.coverImages}
                    onClick={() => navigate(`/playlists/${pl.slug || pl._id}`)}
                    onPlay={canPlay ? () => handlePlayCurated(pl) : undefined}
                  />
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create playlist">
        <form onSubmit={handleSubmit(onCreate)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="playlist-name" className="block text-sm font-medium text-[var(--text-primary)]">
              Name
            </label>
            <input
              id="playlist-name"
              type="text"
              {...register("name")}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              placeholder="Late Night Drive"
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="playlist-desc" className="block text-sm font-medium text-[var(--text-primary)]">
              Description (optional)
            </label>
            <textarea
              id="playlist-desc"
              rows={2}
              {...register("description")}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              placeholder="Songs for late night drives..."
            />
          </div>

          {serverError ? (
            <p className="text-xs text-red-600">{serverError}</p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
      <PlaylistContextMenu
        playlist={menuPlaylist}
        onClose={() => setMenuPlaylist(null)}
      />
    </div>
  );
}
