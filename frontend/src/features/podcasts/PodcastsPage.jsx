import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mic, Search } from "lucide-react";
import { podcastApi } from "../../api/podcast.api";
import { queryKeys } from "../../constants/queryKeys";
import { Input } from "../../components/ui/Input";
import { TrackRow } from "../../components/cards/TrackRow";
import { TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePlayTrack } from "../../hooks/usePlayTrack";

const CATEGORIES = [
  { label: "Trending", query: "trending podcast" },
  { label: "Tech", query: "technology podcast" },
  { label: "Comedy", query: "comedy podcast" },
  { label: "Music", query: "music stories podcast" },
  { label: "Business", query: "business podcast" },
];

export function PodcastsPage() {
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0].query);
  const [searchText, setSearchText] = useState("");
  const debouncedSearch = useDebouncedValue(searchText.trim(), 300);
  const activeQuery = debouncedSearch.length >= 2 ? debouncedSearch : selectedCategory;

  const { data: rawEpisodes = [], isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.podcasts.search(activeQuery),
    queryFn: ({ signal }) => podcastApi.searchPodcasts(activeQuery, 20, signal),
    staleTime: 5 * 60 * 1000,
  });

  const episodes = useMemo(
    () =>
      rawEpisodes.map((ep, idx) => ({
        _id: String(ep._id || ep.id || `pod_${idx}`),
        title: ep.title || "Untitled Episode",
        artist: ep.artist || ep.show || ep.publisher || "Podcast",
        album: ep.show || "Podcast",
        coverArt: ep.coverArt || ep.image || "",
        duration: Number(ep.duration) || 0,
        uri: ep.uri || ep.audioUrl || "",
        source: "podcast",
        playbackType: ep.uri || ep.audioUrl ? "full" : "unavailable",
        isPlayable: Boolean(ep.uri || ep.audioUrl),
        isPodcast: true,
      })),
    [rawEpisodes]
  );

  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Podcasts</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Discover shows, interviews, and full-length episodes
          </p>
        </div>

        <div className="w-full sm:w-72">
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onClear={() => setSearchText("")}
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Search podcasts..."
            aria-label="Search podcasts"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Podcast categories">
        {CATEGORIES.map((cat) => {
          const active = !debouncedSearch && selectedCategory === cat.query;
          return (
            <button
              key={cat.label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSearchText("");
                setSelectedCategory(cat.query);
              }}
              className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                active
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                  : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div>
          {Array.from({ length: 6 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Could not load podcasts" onRetry={refetch} />
      ) : episodes.length === 0 ? (
        <EmptyState
          icon={<Mic className="h-8 w-8" />}
          title="No episodes found"
          description="Try a different podcast topic or keyword."
        />
      ) : (
        <div className="border-t border-[var(--border-subtle)]">
          {episodes.map((ep, idx) => {
            const active = currentTrack && String(currentTrack._id) === String(ep._id);
            return (
              <TrackRow
                key={ep._id}
                index={idx + 1}
                track={ep}
                isActive={Boolean(active)}
                isPlaying={Boolean(active && isPlaying)}
                onPlay={(t) => handlePlayTrack(t, episodes)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
