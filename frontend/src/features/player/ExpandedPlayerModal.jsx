import { useQuery } from "@tanstack/react-query";
import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { catalogApi } from "../../api/catalog.api";
import { queryKeys } from "../../constants/queryKeys";
import { PLAYBACK_STATUS } from "../../constants/playbackStatus";
import { usePlayerStore } from "../../stores/player.store";
import { ExpandedProgressBar } from "./ProgressBar";
import { PlaybackSpeed } from "./PlaybackSpeed";
import { SleepTimer } from "./SleepTimer";
import { LyricsPanel } from "./LyricsPanel";

export function ExpandedPlayerModal() {
  const isExpandedOpen = usePlayerStore((s) => s.isExpandedOpen);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);

  const setExpandedOpen = usePlayerStore((s) => s.setExpandedOpen);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrev = usePlayerStore((s) => s.playPrev);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);

  const { data: lyricsData, isLoading: lyricsLoading } = useQuery({
    queryKey: queryKeys.catalog.lyrics(currentTrack?._id),
    queryFn: ({ signal }) =>
      catalogApi.getLyrics(
        { title: currentTrack.title, artist: currentTrack.artist },
        signal
      ),
    enabled: Boolean(
      isExpandedOpen &&
        currentTrack &&
        !currentTrack.isLiveRadio &&
        !currentTrack.isPodcast
    ),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  if (!isExpandedOpen || !currentTrack) return null;

  const isPlaying = status === PLAYBACK_STATUS.PLAYING;
  const isLive = Boolean(currentTrack.isLiveRadio);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Now playing"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setExpandedOpen(false);
      }}
    >
      <div className="grid max-h-[90vh] w-full max-w-3xl gap-6 overflow-y-auto rounded-[12px] border border-[var(--border-ink)] bg-[var(--bg-surface)] p-6 md:grid-cols-2">
        <div className="flex flex-col items-center">
          <div className="flex w-full items-center justify-between md:hidden">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Now Playing
            </span>
            <button
              type="button"
              onClick={() => setExpandedOpen(false)}
              aria-label="Close now playing"
              className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <img
            src={currentTrack.coverArt}
            alt={currentTrack.title}
            className="mt-2 aspect-square w-full max-w-[280px] rounded-[8px] border border-[var(--border-subtle)] object-cover"
          />

          <div className="mt-4 w-full text-center">
            <h2 className="truncate text-lg font-bold text-[var(--text-primary)]">
              {currentTrack.title}
            </h2>
            <p className="truncate text-sm text-[var(--text-secondary)]">{currentTrack.artist}</p>
          </div>

          <ExpandedProgressBar isLive={isLive} />

          <div className="mt-4 flex items-center gap-4">
            <button
              type="button"
              onClick={playPrev}
              aria-label="Previous"
              className="rounded-full p-2 text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
            >
              <SkipBack className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => playNext("user_skip")}
              aria-label="Next"
              className="rounded-full p-2 text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 flex w-full flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <PlaybackSpeed playbackRate={playbackRate} onSelectRate={setPlaybackRate} />
            <SleepTimer sleepTimerEndsAt={sleepTimerEndsAt} onSelectMinutes={setSleepTimer} />
          </div>
        </div>

        <LyricsPanel
          isLive={isLive}
          isLoading={lyricsLoading}
          lyrics={lyricsData?.lyrics}
          onClose={() => setExpandedOpen(false)}
        />
      </div>
    </div>
  );
}
