import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MediaCard } from "../../components/cards/MediaCard";
import { ArtistCard } from "../../components/cards/ArtistCard";
import { QuickPickCard } from "../../components/cards/QuickPickCard";
import { TrackRow } from "../../components/cards/TrackRow";
import {
  MediaCardSkeleton,
  QuickPickSkeleton,
  TrackRowSkeleton,
} from "../../components/feedback/Skeleton";
import { ErrorState } from "../../components/feedback/ErrorState";
import { EmptyState } from "../../components/feedback/EmptyState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { discoveryApi } from "../../api/discovery.api";
import { normalizeTrack } from "../../utils/normalizeTrack";
import { useCuratedPlaylists, usePersonalizedMixes } from "../../hooks/useDiscovery";
import { useAlbums, useCharts, useTopArtists } from "../../hooks/useCatalog";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { useMe } from "../../hooks/useAuth";
import { usePlayTrack } from "../../hooks/usePlayTrack";
import { useAuthSessionStore } from "../../stores/authSession.store";

const FILTER_CHIPS = ["All", "Popular", "Hindi", "Punjabi", "English"];

export function ExplorePage() {
  const navigate = useNavigate();
  const { data: user } = useMe();
  const [selectedChip, setSelectedChip] = useState("All");
  const [menuTrack, setMenuTrack] = useState(null);

  const {
    data: curatedPlaylists = [],
    isLoading: curatedLoading,
    isError: curatedError,
    refetch: refetchCurated,
  } = useCuratedPlaylists({ summary: true });

  const handlePlayCuratedPlaylist = async (playlist) => {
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

  const { data: mixes = [] } = usePersonalizedMixes(Boolean(user));
  const languageFilter =
    selectedChip === "All" || selectedChip === "Popular" ? "" : selectedChip;

  const {
    data: chartsData,
    isLoading: chartsLoading,
    isError: chartsError,
    refetch: refetchCharts,
  } = useCharts({ page: 1, limit: 12, language: languageFilter });

  const { data: albums = [], isLoading: albumsLoading } = useAlbums();
  const { data: artists = [], isLoading: artistsLoading } = useTopArtists();
  const { data: likedSongs = [] } = useLikedSongs();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const openAuthModal = useAuthSessionStore((s) => s.openAuthModal);

  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  const chartTracks = chartsData?.tracks || [];
  const quickPicks = chartTracks.slice(0, 6);

  const filteredPlaylists = useMemo(() => {
    if (selectedChip === "All" || selectedChip === "Popular") return curatedPlaylists;
    const lower = selectedChip.toLowerCase();
    const matched = curatedPlaylists.filter(
      (p) =>
        p.name?.toLowerCase().includes(lower) ||
        p.description?.toLowerCase().includes(lower) ||
        p.slug?.toLowerCase().includes(lower)
    );
    return matched.length > 0 ? matched : curatedPlaylists;
  }, [curatedPlaylists, selectedChip]);

  return (
    <div className="space-y-8">
      <div
        data-testid="explore-sticky-header"
        className="sticky -top-6 z-10 -mx-4 -mt-6 space-y-4 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 pb-4 pt-6 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      >
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Explore</h1>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter explore">
          {FILTER_CHIPS.map((chip) => {
            const active = selectedChip === chip;
            return (
              <button
                key={chip}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedChip(chip)}
                className={`h-[33px] rounded-[16px] border px-4 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
      </div>

      {/* Curated Playlists */}
      <section aria-labelledby="curated-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="curated-heading" className="text-lg font-semibold text-[var(--text-primary)]">
            Discover your next favourite
          </h2>
          <Link to="/playlists" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            See all →
          </Link>
        </div>

        {curatedLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : curatedError ? (
          <ErrorState title="Could not load curated playlists" onRetry={refetchCurated} />
        ) : filteredPlaylists.length === 0 ? (
          <EmptyState
            title="No curated playlists yet"
            description="Playlists will appear here once catalog sync completes."
          />
        ) : (
          <div className="flex gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filteredPlaylists.map((playlist) => {
              const count = playlist.trackCount ?? playlist.musics?.length ?? 0;
              const canPlay =
                playlist.musics?.some((t) => t.isPlayable !== false) ||
                (playlist.musics?.length === 0 && count > 0);
              return (
                <MediaCard
                  key={playlist._id || playlist.slug}
                  className="w-[164px] shrink-0 sm:w-[184px]"
                  title={playlist.name}
                  subtitle={count > 0 ? `Curated playlist · ${count} tracks` : "Curated playlist"}
                  coverArt={playlist.coverArt || playlist.musics?.[0]?.coverArt}
                  coverImages={playlist.coverImages}
                  onClick={() => navigate(`/playlists/${playlist.slug || playlist._id}`)}
                  onPlay={canPlay ? () => handlePlayCuratedPlaylist(playlist) : undefined}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Personalized Mixes (when signed in) */}
      {user && mixes.length > 0 ? (
        <section aria-labelledby="mixes-heading" className="space-y-3">
          <h2 id="mixes-heading" className="text-lg font-semibold text-[var(--text-primary)]">
            Made for you
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {mixes.map((mix) => (
              <MediaCard
                key={mix._id || mix.slug || mix.name}
                title={mix.name}
                subtitle={mix.description || "Personalized mix"}
                coverArt={mix.coverArt || mix.musics?.[0]?.coverArt}
                onClick={() =>
                  mix.musics?.length > 0 && handlePlayTrack(mix.musics[0], mix.musics)
                }
                onPlay={
                  mix.musics?.length > 0
                    ? () => handlePlayTrack(mix.musics[0], mix.musics)
                    : undefined
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Quick Picks */}
      <section aria-labelledby="quick-picks-heading" className="space-y-3">
        <h2 id="quick-picks-heading" className="text-lg font-semibold text-[var(--text-primary)]">
          Quick picks
        </h2>
        {chartsLoading ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <QuickPickSkeleton key={i} />
            ))}
          </div>
        ) : quickPicks.length > 0 ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {quickPicks.map((track) => (
              <QuickPickCard
                key={track._id}
                track={track}
                isActive={currentTrack && String(currentTrack._id) === String(track._id)}
                onPlay={(t) => handlePlayTrack(t, chartTracks)}
              />
            ))}
          </div>
        ) : null}
      </section>

      {/* Explore Albums */}
      {albumsLoading || albums.length > 0 ? (
        <section aria-labelledby="albums-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="albums-heading" className="text-lg font-semibold text-[var(--text-primary)]">
              Explore albums
            </h2>
            <Link to="/albums" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              See all →
            </Link>
          </div>
          {albumsLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <MediaCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {albums.slice(0, 5).map((album) => (
                <MediaCard
                  key={album._id}
                  title={album.title}
                  subtitle={album.artistName || album.artist?.username || "Album"}
                  coverArt={album.coverArt || album.musics?.[0]?.coverArt}
                  onClick={() => navigate(`/albums/${album._id}`)}
                />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* Top Charts */}
      <section aria-labelledby="charts-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="charts-heading" className="text-lg font-semibold text-[var(--text-primary)]">
            Top Charts
          </h2>
          <Link to="/music" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            Full chart →
          </Link>
        </div>

        {chartsLoading ? (
          <div>
            {Array.from({ length: 5 }).map((_, i) => (
              <TrackRowSkeleton key={i} />
            ))}
          </div>
        ) : chartsError ? (
          <ErrorState title="Could not load Top Charts" onRetry={refetchCharts} />
        ) : chartTracks.length === 0 ? (
          <EmptyState title="No tracks found" description="Try another language filter." />
        ) : (
          <div className="border-t border-[var(--border-subtle)]">
            {chartTracks.map((track, idx) => {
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
                  onPlay={(t) => handlePlayTrack(t, chartTracks)}
                  onToggleLike={(t) => {
                    if (!user) {
                      openAuthModal("login");
                      return;
                    }
                    toggleLikeMutation.mutate({ track: t, liked: !liked });
                  }}
                  onMore={(t) => setMenuTrack(t)}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Popular Artists */}
      {artistsLoading || artists.length > 0 ? (
        <section aria-labelledby="artists-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="artists-heading" className="text-lg font-semibold text-[var(--text-primary)]">
              Popular artists
            </h2>
            <Link to="/artists" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              See all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {artists.slice(0, 5).map((artist) => (
              <ArtistCard
                key={artist._id || artist.id || artist.name}
                name={artist.name || artist.username}
                image={artist.avatar || artist.image || artist.coverArt || artist.thumbnail}
                onClick={() =>
                  navigate(
                    `/artists/${encodeURIComponent(
                      artist._id || artist.id || artist.name || artist.username
                    )}`
                  )
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      <TrackContextMenuModal track={menuTrack} onClose={() => setMenuTrack(null)} />
    </div>
  );
}
