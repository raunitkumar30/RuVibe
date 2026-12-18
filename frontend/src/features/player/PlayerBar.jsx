import { ListMusic, Maximize2 } from "lucide-react";
import { playbackApi } from "../../api/playback.api";
import { PLAYBACK_STATUS } from "../../constants/playbackStatus";
import { usePlayerStore } from "../../stores/player.store";
import { QueueDrawer } from "./QueueDrawer";
import { ExpandedPlayerModal } from "./ExpandedPlayerModal";
import { PlayerProgressBar, PlayerTimeDisplay } from "./ProgressBar";
import { TrackInformation } from "./TrackInformation";
import { PlaybackControls } from "./PlaybackControls";
import { VolumeControls } from "./VolumeControls";

export function PlayerBar() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const errorMessage = usePlayerStore((s) => s.errorMessage);
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);

  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrev = usePlayerStore((s) => s.playPrev);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const setExpandedOpen = usePlayerStore((s) => s.setExpandedOpen);

  const isPlaying = status === PLAYBACK_STATUS.PLAYING;
  const isLoading = status === PLAYBACK_STATUS.LOADING;
  const isLive = Boolean(currentTrack?.isLiveRadio);

  const handleUserNext = () => {
    if (currentTrack && !currentTrack.isLiveRadio && !currentTrack.isPodcast) {
      playbackApi.recordSkip(currentTrack._id, "user_skip").catch(() => {});
    }
    playNext("user_skip");
  };

  return (
    <>
      <QueueDrawer />
      <ExpandedPlayerModal />

      <footer
        aria-label="Music player"
        className="relative z-20 shrink-0 border-t border-[var(--border-player)] bg-[var(--bg-player)]"
      >
        <PlayerProgressBar isLive={isLive} hasTrack={Boolean(currentTrack)} />

        <div className="mx-auto flex h-[55px] max-w-7xl items-center justify-between gap-3 px-4 2xl:max-w-[1440px]">
          <TrackInformation
            currentTrack={currentTrack}
            errorMessage={errorMessage}
            onOpenExpanded={() => setExpandedOpen(true)}
          />

          <PlaybackControls
            hasTrack={Boolean(currentTrack)}
            isPlaying={isPlaying}
            isLoading={isLoading}
            isShuffle={isShuffle}
            repeatMode={repeatMode}
            isQueueOpen={isQueueOpen}
            onToggleShuffle={toggleShuffle}
            onPrev={playPrev}
            onTogglePlayPause={togglePlayPause}
            onNext={handleUserNext}
            onCycleRepeat={cycleRepeat}
            onToggleQueue={() => setQueueOpen(!isQueueOpen)}
          />

          <div className="hidden flex-1 items-center justify-end gap-3 md:flex">
            <PlayerTimeDisplay isLive={isLive} />

            <VolumeControls
              volume={volume}
              isMuted={isMuted}
              onToggleMute={toggleMute}
              onSetVolume={setVolume}
            />

            <button
              type="button"
              onClick={() => setQueueOpen(!isQueueOpen)}
              aria-label="Toggle queue"
              aria-pressed={isQueueOpen}
              className={`rounded-full p-1.5 ${
                isQueueOpen
                  ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-active-hover)]"
              }`}
            >
              <ListMusic className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={!currentTrack}
              onClick={() => setExpandedOpen(true)}
              aria-label="Expand player"
              className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-active-hover)] disabled:opacity-40"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
