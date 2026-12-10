import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, FastForward, ListPlus, FolderPlus } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "../store/usePlayerStore";
import { useToastStore } from "../store/useToastStore";

/**
 * Reusable 3-dots floating track menu (Play Next, Add to Queue, Add to Playlist).
 */
export default function TrackActionMenu({ track, onAddToPlaylist }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  const { addToQueue, playNextInQueue } = usePlayerStore(useShallow((state) => ({ addToQueue: state.addToQueue, playNextInQueue: state.playNextInQueue })));
  const { showToast } = useToastStore();

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
        title="More options"
      >
        <MoreHorizontal size={16} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-9 w-44 bg-[#1b1d2a] border border-white/10 rounded-2xl shadow-2xl p-1.5 z-50 animate-fadeIn space-y-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              playNextInQueue(track);
              setIsOpen(false);
              showToast(`"${track.title}" will play next`);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-300 hover:text-white hover:bg-white/5 rounded-xl cursor-pointer transition-colors"
          >
            <FastForward size={14} className="text-blue-400" />
            <span>Play Next</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              addToQueue(track);
              setIsOpen(false);
              showToast(`Added "${track.title}" to queue`);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-300 hover:text-white hover:bg-white/5 rounded-xl cursor-pointer transition-colors"
          >
            <ListPlus size={14} className="text-purple-400" />
            <span>Add to Queue</span>
          </button>

          {onAddToPlaylist && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAddToPlaylist(track);
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-300 hover:text-white hover:bg-white/5 rounded-xl cursor-pointer transition-colors"
            >
              <FolderPlus size={14} className="text-emerald-400" />
              <span>Add to Playlist</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
