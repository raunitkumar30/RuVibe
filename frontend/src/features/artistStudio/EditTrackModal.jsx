import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";

export function EditTrackModal({ track, onClose, onSave, isPending }) {
  const [editTitle, setEditTitle] = useState(track?.title || "");
  const [editGenre, setEditGenre] = useState(track?.genre || "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!track || !editTitle.trim()) return;
    await onSave({
      id: track._id,
      payload: { title: editTitle.trim(), genre: editGenre.trim() },
    });
  };

  return (
    <Modal open={Boolean(track)} onClose={onClose} title="Edit track">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="ed-title" className="block text-xs font-medium text-[var(--text-secondary)]">
            Title
          </label>
          <input
            id="ed-title"
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label htmlFor="ed-genre" className="block text-xs font-medium text-[var(--text-secondary)]">
            Genre
          </label>
          <input
            id="ed-genre"
            type="text"
            value={editGenre}
            onChange={(e) => setEditGenre(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
