import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play, Radio, Search } from "lucide-react";
import { radioApi } from "../../api/radio.api";
import { queryKeys } from "../../constants/queryKeys";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { MediaCardSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePlayTrack } from "../../hooks/usePlayTrack";

const STATION_FILTERS = [
  { label: "Hits", query: "hits" },
  { label: "India", query: "india" },
  { label: "Hindi", query: "hindi" },
  { label: "Pop", query: "pop" },
  { label: "Lo-Fi", query: "lofi" },
  { label: "Jazz", query: "jazz" },
  { label: "Classical", query: "classical" },
];

export function RadioPage() {
  const [selectedFilter, setSelectedFilter] = useState("hits");
  const [searchText, setSearchText] = useState("");
  const debouncedSearch = useDebouncedValue(searchText.trim(), 300);
  const activeQuery = debouncedSearch.length >= 2 ? debouncedSearch : selectedFilter;

  const { data: rawStations = [], isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.radio.stations({ q: activeQuery }),
    queryFn: ({ signal }) => radioApi.getStations(activeQuery, 15, signal),
    staleTime: 5 * 60 * 1000,
  });

  const stations = useMemo(
    () =>
      rawStations.map((st, idx) => ({
        _id: String(st._id || st.id || st.stationuuid || `radio_${idx}`),
        title: st.title || st.name || "Live Station",
        artist: st.artist || st.country || st.tags || "Live Radio",
        coverArt: st.coverArt || st.favicon || "",
        duration: 0,
        uri: st.uri || st.url_resolved || st.url || "",
        source: "radio",
        playbackType: st.uri || st.url_resolved || st.url ? "full" : "unavailable",
        isPlayable: Boolean(st.uri || st.url_resolved || st.url),
        isLiveRadio: true,
        country: st.country || "",
      })),
    [rawStations]
  );

  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Live Radio</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Stream live stations by genre or country
          </p>
        </div>

        <div className="w-full sm:w-72">
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onClear={() => setSearchText("")}
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Search stations..."
            aria-label="Search radio stations"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Radio filters">
        {STATION_FILTERS.map((f) => {
          const active = !debouncedSearch && selectedFilter === f.query;
          return (
            <button
              key={f.label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSearchText("");
                setSelectedFilter(f.query);
              }}
              className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                active
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                  : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Could not load radio stations" onRetry={refetch} />
      ) : stations.length === 0 ? (
        <EmptyState
          icon={<Radio className="h-8 w-8" />}
          title="No stations found"
          description="Try another genre or country filter."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((station) => {
            const active =
              currentTrack && String(currentTrack._id) === String(station._id);
            return (
              <div
                key={station._id}
                className={`flex items-center justify-between gap-3 rounded-[8px] border p-3.5 transition-colors ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--bg-surface-hover)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-[var(--bg-placeholder)] text-white">
                    {station.coverArt ? (
                      <img
                        src={station.coverArt}
                        alt={station.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Radio className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {station.title}
                      </p>
                      <Badge variant="ink">LIVE</Badge>
                    </div>
                    <p className="truncate text-xs text-[var(--text-muted)]">{station.artist}</p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!station.isPlayable}
                  onClick={() => handlePlayTrack(station, stations)}
                  aria-label={`Play ${station.title}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
                >
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {isPlaying && currentTrack?.isLiveRadio ? (
        <p className="text-xs text-[var(--text-muted)]">
          Streaming live: <span className="font-medium text-[var(--text-primary)]">{currentTrack.title}</span>
        </p>
      ) : null}
    </div>
  );
}
