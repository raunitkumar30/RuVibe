import { useMemo, useState } from "react";
import { Disc3 } from "lucide-react";
import { normalizeTrack } from "../../utils/normalizeTrack";
import { Button } from "../../components/ui/Button";
import { usePlayTrack } from "../../hooks/usePlayTrack";
import {
  useArtistAnalytics,
  useArtistStudioMutations,
  useMyUploads,
} from "../../hooks/useArtistStudio";
import { ArtistStatsCards } from "./ArtistStatsCards";
import { UploadTrackForm } from "./UploadTrackForm";
import { ManageTracks } from "./ManageTracks";
import { CreateAlbumModal } from "./CreateAlbumModal";
import { EditTrackModal } from "./EditTrackModal";

export function ArtistStudioPage() {
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [albumOpen, setAlbumOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState(null);

  const { data: analytics, isError: analyticsError, refetch: refetchAnalytics } = useArtistAnalytics();
  const { data: rawUploads = [], isLoading: uploadsLoading } = useMyUploads();
  const {
    uploadMutation,
    createAlbumMutation,
    updateTrackMutation,
    deleteTrackMutation,
  } = useArtistStudioMutations();

  const uploads = useMemo(
    () => rawUploads.map(normalizeTrack).filter(Boolean),
    [rawUploads]
  );

  const handleSaveEdit = async ({ id, payload }) => {
    await updateTrackMutation.mutateAsync({ id, payload });
    setEditingTrack(null);
    setFeedback("Track updated.");
  };

  const handleDeleteTrack = async (id) => {
    await deleteTrackMutation.mutateAsync(id);
    setFeedback("Track deleted.");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Artist Studio</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Upload original music, publish albums, and review real catalog analytics
          </p>
        </div>

        <Button variant="secondary" onClick={() => setAlbumOpen(true)}>
          <Disc3 className="h-4 w-4" />
          New album
        </Button>
      </div>

      {feedback ? (
        <div className="rounded-[8px] border border-[var(--border-ink)] bg-[var(--bg-surface-hover)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)]">
          {feedback}
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-[8px] border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {errorMsg}
        </div>
      ) : null}

      <ArtistStatsCards
        analytics={analytics}
        uploadsCount={uploads.length}
        isError={analyticsError}
        onRetry={refetchAnalytics}
      />

      <UploadTrackForm
        onUpload={(formData) => uploadMutation.mutateAsync(formData)}
        isPending={uploadMutation.isPending}
        onFeedback={setFeedback}
        onError={setErrorMsg}
      />

      <ManageTracks
        uploads={uploads}
        isLoading={uploadsLoading}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onPlay={handlePlayTrack}
        onEdit={setEditingTrack}
        onDelete={handleDeleteTrack}
      />

      <CreateAlbumModal
        open={albumOpen}
        onClose={() => setAlbumOpen(false)}
        uploads={uploads}
        onCreateAlbum={(payload) => createAlbumMutation.mutateAsync(payload)}
        isPending={createAlbumMutation.isPending}
        onFeedback={setFeedback}
        onError={setErrorMsg}
      />

      <EditTrackModal
        key={editingTrack?._id || "closed"}
        track={editingTrack}
        onClose={() => setEditingTrack(null)}
        onSave={handleSaveEdit}
        isPending={updateTrackMutation.isPending}
      />
    </div>
  );
}
