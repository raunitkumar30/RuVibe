import { useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { catalogApi } from "../../api/catalog.api";
import { queryKeys } from "../../constants/queryKeys";
import { normalizeTrack } from "../../utils/normalizeTrack";
import { TrackRow } from "../../components/cards/TrackRow";
import { TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { ErrorState } from "../../components/feedback/ErrorState";
import { EmptyState } from "../../components/feedback/EmptyState";
import { Button } from "../../components/ui/Button";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { useMe } from "../../hooks/useAuth";
import { usePlayTrack } from "../../hooks/usePlayTrack";

const LANGUAGES = ["All", "Hindi", "Punjabi", "English", "Tamil"];

export function MusicPage() {
  const { data: user } = useMe();
  const [language, setLanguage] = useState("All");
  const [menuTrack, setMenuTrack] = useState(null);

  const queryLang = language === "All" ? "" : language;

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    refetch,
  } = useInfiniteQuery({
    queryKey: queryKeys.catalog.charts({ language: queryLang, limit: 15, infinite: true }),
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const res = await catalogApi.getCharts(
        { page: pageParam, limit: 15, language: queryLang },
        signal
      );
      const rawTracks = res.musics || res.tracks || [];
      return {
        tracks: rawTracks.map(normalizeTrack).filter(Boolean),
        hasMore: Boolean(res.hasMore),
        nextPage: res.hasMore ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    staleTime: 5 * 60 * 1000,
  });

  const tracks = useMemo(() => {
    const all = (data?.pages || []).flatMap((p) => p.tracks);
    const seen = new Set();
    return all.filter((t) => {
      const id = String(t._id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [data]);

  const { data: likedSongs = [] } = useLikedSongs();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Music</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Browse trending tracks and top charts by language
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Language filter">
          {LANGUAGES.map((lang) => {
            const active = language === lang;
            return (
              <button
                key={lang}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLanguage(lang)}
                className={`h-8 rounded-[6px] border px-3 text-xs font-medium transition-colors ${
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

      {isLoading ? (
        <div>
          {Array.from({ length: 8 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Could not load music catalog" onRetry={refetch} />
      ) : tracks.length === 0 ? (
        <EmptyState title="No songs available" description="Try switching the language filter." />
      ) : (
        <>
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

          {hasNextPage ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                loading={isFetchingNextPage}
                onClick={() => fetchNextPage()}
              >
                Load more
              </Button>
            </div>
          ) : null}
        </>
      )}

      <TrackContextMenuModal track={menuTrack} onClose={() => setMenuTrack(null)} />
    </div>
  );
}
