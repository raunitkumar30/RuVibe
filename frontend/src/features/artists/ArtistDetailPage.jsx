import { useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Play, UserCheck, UserPlus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { TrackRow } from "../../components/cards/TrackRow";
import { MediaCard } from "../../components/cards/MediaCard";
import { TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { useAlbums, useSearchCatalog, useTopArtists } from "../../hooks/useCatalog";
import { useLibrary, useToggleFollowArtist } from "../../hooks/usePlaylists";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { useMe } from "../../hooks/useAuth";
import { usePlayTrack } from "../../hooks/usePlayTrack";
import { useAuthSessionStore } from "../../stores/authSession.store";

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80";

export function ArtistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const decodedId = decodeURIComponent(id || "");
  const stateArtist = location.state?.artist || null;
  const queryArtistName = searchParams.get("name") || "";

  const { data: user } = useMe();
  const { data: topArtists = [] } = useTopArtists();
  const { data: albums = [] } = useAlbums();
  const { data: libraryData } = useLibrary();
  const { data: likedSongs = [] } = useLikedSongs();

  const toggleFollowMutation = useToggleFollowArtist();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const openAuthModal = useAuthSessionStore((s) => s.openAuthModal);
  const [menuTrack, setMenuTrack] = useState(null);

  const matchedArtist = useMemo(() => {
    return topArtists.find(
      (a) =>
        String(a._id || a.id) === decodedId ||
        String(a.name || a.username).toLowerCase() === decodedId.toLowerCase()
    );
  }, [topArtists, decodedId]);

  const artistName =
    stateArtist?.name ||
    matchedArtist?.name ||
    matchedArtist?.username ||
    queryArtistName ||
    decodedId;
  const { data: searchData, isLoading } = useSearchCatalog(artistName, 1);

  const tracks = searchData?.tracks || [];
  const artistAlbums = useMemo(() => {
    const lower = artistName.toLowerCase();
    return albums.filter((alb) =>
      String(alb.artistName || alb.artist?.username || "")
        .toLowerCase()
        .includes(lower)
    );
  }, [albums, artistName]);

  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  const isFollowed = Boolean(
    libraryData?.followedArtists?.some(
      (name) => name.toLowerCase() === artistName.toLowerCase()
    )
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-6 sm:flex-row sm:items-center">
        <img
          src={
            stateArtist?.avatar ||
            stateArtist?.thumbnail ||
            matchedArtist?.avatar ||
            matchedArtist?.image ||
            matchedArtist?.coverArt ||
            matchedArtist?.thumbnail ||
            tracks[0]?.coverArt ||
            FALLBACK_AVATAR
          }
          alt={artistName}
          className="h-32 w-32 shrink-0 rounded-full border border-[var(--border-subtle)] object-cover"
        />

        <div className="min-w-0 flex-1 space-y-2">
          <Badge variant="outline">ARTIST</Badge>
          <h1 className="truncate text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {artistName}
          </h1>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Button
              disabled={tracks.length === 0}
              onClick={() => tracks[0] && handlePlayTrack(tracks[0], tracks)}
            >
              <Play className="h-4 w-4 fill-current" />
              Play top tracks
            </Button>

            <Button
              variant="secondary"
              loading={toggleFollowMutation.isPending}
              onClick={() => {
                if (!user) {
                  openAuthModal("login");
                  return;
                }
                toggleFollowMutation.mutate({
                  artistName,
                  followed: !isFollowed,
                });
              }}
            >
                {isFollowed ? (
                  <>
                    <UserCheck className="h-4 w-4" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Follow
                  </>
                )}
              </Button>
            </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Popular tracks</h2>
        {isLoading ? (
          <div>
            {Array.from({ length: 5 }).map((_, i) => (
              <TrackRowSkeleton key={i} />
            ))}
          </div>
        ) : tracks.length === 0 ? (
          <EmptyState title="No tracks found for this artist" />
        ) : (
          <div className="border-t border-[var(--border-subtle)]">
            {tracks.map((track, idx) => {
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
                  onPlay={(t) => handlePlayTrack(t, tracks)}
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

      {artistAlbums.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Albums</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {artistAlbums.map((alb) => (
              <MediaCard
                key={alb._id}
                title={alb.title}
                subtitle="Album"
                coverArt={alb.coverArt || alb.musics?.[0]?.coverArt}
                onClick={() => navigate(`/albums/${alb._id}`)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <TrackContextMenuModal track={menuTrack} onClose={() => setMenuTrack(null)} />
    </div>
  );
}
