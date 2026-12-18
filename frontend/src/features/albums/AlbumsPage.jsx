import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Disc3 } from "lucide-react";
import { MediaCard } from "../../components/cards/MediaCard";
import { MediaCardSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { AlbumContextMenu } from "../../components/shared/AlbumContextMenu";
import { useAlbums } from "../../hooks/useCatalog";

export function AlbumsPage() {
  const navigate = useNavigate();
  const { data: albums = [], isLoading, isError, refetch } = useAlbums();
  const [menuAlbum, setMenuAlbum] = useState(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Albums</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Explore full albums and collections across RuVibe
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Could not load albums" onRetry={refetch} />
      ) : albums.length === 0 ? (
        <EmptyState
          icon={<Disc3 className="h-8 w-8" />}
          title="No albums available"
          description="Check back soon as artists and catalog sync publish new albums."
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {albums.map((album) => (
            <MediaCard
              key={album._id}
              title={album.title}
              subtitle={album.artistName || album.artist?.username || "Album"}
              coverArt={album.coverArt || album.musics?.[0]?.coverArt}
              onClick={() => navigate(`/albums/${album._id}`)}
              onMore={() => setMenuAlbum(album)}
            />
          ))}
        </div>
      )}

      <AlbumContextMenu album={menuAlbum} onClose={() => setMenuAlbum(null)} />
    </div>
  );
}
