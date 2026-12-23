import { useNavigate } from "react-router-dom";
import { Users } from "lucide-react";
import { ArtistCard } from "../../components/cards/ArtistCard";
import { MediaCardSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { useTopArtists } from "../../hooks/useCatalog";
import { useLibrary } from "../../hooks/usePlaylists";
import { useMe } from "../../hooks/useAuth";

export function ArtistsPage() {
  const navigate = useNavigate();
  const { data: user } = useMe();
  const { data: artists = [], isLoading, isError, refetch } = useTopArtists();
  const { data: libraryData } = useLibrary();

  const followedArtists = libraryData?.followedArtists || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Artists</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Discover popular artists and manage artists you follow
        </p>
      </div>

      {user && followedArtists.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Following</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {followedArtists.map((name) => {
              const matched = artists.find(
                (a) => String(a.name || a.username).toLowerCase() === String(name).toLowerCase()
              );
              return (
                <ArtistCard
                  key={name}
                  name={name}
                  subtitle="Following"
                  image={matched?.avatar || matched?.image || matched?.coverArt || matched?.thumbnail}
                  onClick={() => navigate(`/artists/${encodeURIComponent(name)}`)}
                />
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Popular artists</h2>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <ErrorState title="Could not load artists" onRetry={refetch} />
        ) : artists.length === 0 ? (
          <EmptyState
            icon={<Users className="h-8 w-8" />}
            title="No artists available"
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {artists.map((artist) => (
              <ArtistCard
                key={artist._id || artist.id || artist.name}
                name={artist.name || artist.username}
                image={artist.avatar || artist.image || artist.coverArt || artist.thumbnail}
                onClick={() =>
                  navigate(
                    `/artists/${encodeURIComponent(
                      artist._id || artist.id || artist.name || artist.username
                    )}`
                  )
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
