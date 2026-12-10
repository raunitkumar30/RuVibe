import { Play, Pause } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "../store/usePlayerStore";

export default function QuickPicks({ tracks = [] }) {
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayerStore(useShallow((state) => ({ currentTrack: state.currentTrack, isPlaying: state.isPlaying, playTrack: state.playTrack, togglePlay: state.togglePlay })));

  const picks = tracks.slice(0, 6);
  if (picks.length === 0) return null;

  return (
    <section className="select-none">
      <h2 className="text-base font-bold text-white tracking-wide mb-3.5">
        Quick picks
      </h2>

      <div className="grid grid-cols-1 @lg:grid-cols-2 @3xl:grid-cols-3 gap-3">
        {picks.map((track, idx) => {
          const isCurrent = currentTrack?._id === track._id;
          const isThisPlaying = isCurrent && isPlaying;
          const artistName =
            typeof track.artist === "object"
              ? track.artist?.username || track.artist?.name || "Artist"
              : track.artist || "Artist";

          return (
            <div
              key={track._id || idx}
              onClick={() => {
                if (isCurrent) togglePlay();
                else playTrack(track, tracks);
              }}
              className={`group flex items-center justify-between gap-3 p-2.5 pr-3.5 rounded-2xl border transition-all cursor-pointer ${
                isCurrent
                  ? "bg-blue-600/15 border-blue-500/35"
                  : "bg-[#181a24]/80 hover:bg-[#1f2230] border-white/5"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  loading="lazy"
                  decoding="async"
                  src={track.thumbnail || track.coverArt || "https://via.placeholder.com/150"}
                  alt={track.title}
                  loading="lazy"
                  decoding="async"
                  className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#242738]"
                />
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold truncate transition-colors ${
                      isCurrent ? "text-blue-400" : "text-white group-hover:text-blue-400"
                    }`}
                  >
                    {track.title}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate mt-0.5">
                    {artistName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label={isThisPlaying ? "Pause" : "Play"}
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                  isThisPlaying
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                    : "bg-white/10 text-gray-200 group-hover:bg-blue-600 group-hover:text-white"
                }`}
              >
                {isThisPlaying ? (
                  <Pause size={13} fill="currentColor" />
                ) : (
                  <Play size={13} fill="currentColor" className="ml-0.5" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
