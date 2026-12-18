import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { getApiErrorMessage } from "../../api/client";

export function CreateAlbumModal({ open, onClose, uploads, onCreateAlbum, isPending, onFeedback, onError }) {
  const [albumTitle, setAlbumTitle] = useState("");
  const [selectedTrackIds, setSelectedTrackIds] = useState([]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    onFeedback("");
    onError("");
    if (!albumTitle.trim()) return;
    try {
      await onCreateAlbum({
        title: albumTitle.trim(),
        musics: selectedTrackIds,
      });
      setAlbumTitle("");
      setSelectedTrackIds([]);
      onClose();
      onFeedback("Album created successfully.");
    } catch (err) {
      onError(getApiErrorMessage(err, "Album creation failed"));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create album">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="alb-title" className="block text-xs font-medium text-[var(--text-secondary)]">
            Album title
          </label>
          <input
            id="alb-title"
            type="text"
            value={albumTitle}
            onChange={(e) => setAlbumTitle(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 text-sm text-[var(--text-primary)]"
          />
        </div>

        {uploads.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Include tracks</p>
            <div className="max-h-40 space-y-1 overflow-y-auto rounded-[8px] border border-[var(--border-subtle)] p-2">
              {uploads.map((t) => (
                <label key={t._id} className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={selectedTrackIds.includes(t._id)}
                    onChange={() =>
                      setSelectedTrackIds((prev) =>
                        prev.includes(t._id)
                          ? prev.filter((id) => id !== t._id)
                          : [...prev, t._id]
                      )
                    }
                    className="accent-[var(--accent-primary)]"
                  />
                  <span className="truncate">{t.title}</span>
                </label>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            Create album
          </Button>
        </div>
      </form>
    </Modal>
  );
}
