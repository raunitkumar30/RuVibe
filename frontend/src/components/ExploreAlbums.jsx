import { useEffect, useState } from "react";
import { Disc } from "lucide-react";
import api from "../api/axios";

export default function ExploreAlbums({ onSeeAllAlbums, onSelectAlbum }) {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadAlbums() {
      try {
        const res = await api.get("/music/albums?page=1&limit=6");
        if (mounted) {
          setAlbums((res.data?.albums || []).slice(0, 6));
        }
      } catch (err) {
        console.error("Failed to load explore albums:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadAlbums();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section className="select-none">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-white tracking-wide">
            Explore albums
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Featured studio collections
          </p>
        </div>

        {onSeeAllAlbums && (
          <button
            onClick={onSeeAllAlbums}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer transition-colors"
          >
            See all →
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 @sm:grid-cols-3 @2xl:grid-cols-4 @4xl:grid-cols-6 gap-3.5">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="aspect-square rounded-2xl bg-[#181a24]/60 border border-white/5 animate-pulse"
            />
          ))}
        </div>
      ) : albums.length === 0 ? (
        <div className="py-12 rounded-2xl bg-[#181a24]/50 border border-white/5 text-center text-xs text-gray-500 flex flex-col items-center gap-2">
          <Disc size={24} className="text-gray-600" />
          <span>No albums available right now.</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 @sm:grid-cols-3 @2xl:grid-cols-4 @4xl:grid-cols-6 gap-3.5">
          {albums.map((album) => {
            const artistLabel =
              typeof album.artist === "object"
                ? album.artist?.username || "Various Artists"
                : album.artist || "Various Artists";

            return (
              <div
                key={album._id}
                onClick={() =>
                  onSelectAlbum ? onSelectAlbum(album) : onSeeAllAlbums?.()
                }
                className="group bg-[#181a24]/80 hover:bg-[#1f2230] p-3 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all cursor-pointer"
              >
                <div className="aspect-square rounded-xl overflow-hidden bg-[#242738] mb-2.5">
                  <img
                    loading="lazy"
                    decoding="async"
                    src={album.coverArt || album.thumbnail}
                    alt={album.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <p className="text-xs font-bold text-white truncate group-hover:text-blue-400 transition-colors">
                  {album.title}
                </p>
                <p className="text-[10px] text-gray-400 truncate mt-0.5">
                  {artistLabel}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
