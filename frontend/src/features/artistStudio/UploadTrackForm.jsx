import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { getApiErrorMessage } from "../../api/client";

export function UploadTrackForm({ onUpload, isPending, onFeedback, onError }) {
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    onFeedback("");
    onError("");
    if (!title.trim() || !audioFile) {
      onError("Track title and audio file are required.");
      return;
    }

    const formData = new FormData();
    formData.append("title", title.trim());
    if (genre.trim()) formData.append("genre", genre.trim());
    formData.append("file", audioFile);
    if (coverFile) formData.append("coverImage", coverFile);

    try {
      await onUpload(formData);
      setTitle("");
      setGenre("");
      setAudioFile(null);
      setCoverFile(null);
      onFeedback("Track uploaded successfully.");
    } catch (err) {
      onError(getApiErrorMessage(err, "Upload failed"));
    }
  };

  return (
    <section className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
      <h2 className="text-base font-semibold text-[var(--text-primary)]">Upload track</h2>
      <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="up-title" className="block text-xs font-medium text-[var(--text-secondary)]">
            Track title
          </label>
          <input
            id="up-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Song title"
            className="mt-1.5 h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 text-sm text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label htmlFor="up-genre" className="block text-xs font-medium text-[var(--text-secondary)]">
            Genre
          </label>
          <input
            id="up-genre"
            type="text"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            placeholder="Pop, Indie, Acoustic..."
            className="mt-1.5 h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 text-sm text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label htmlFor="up-audio" className="block text-xs font-medium text-[var(--text-secondary)]">
            Audio file (MP3, WAV, AAC, M4A, OGG)
          </label>
          <input
            id="up-audio"
            type="file"
            accept="audio/*"
            onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
            className="mt-1.5 block w-full text-xs text-[var(--text-secondary)]"
          />
        </div>

        <div>
          <label htmlFor="up-cover" className="block text-xs font-medium text-[var(--text-secondary)]">
            Cover image (optional)
          </label>
          <input
            id="up-cover"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
            className="mt-1.5 block w-full text-xs text-[var(--text-secondary)]"
          />
        </div>

        <div className="sm:col-span-2">
          <Button type="submit" loading={isPending}>
            <Upload className="h-4 w-4" />
            Upload track
          </Button>
        </div>
      </form>
    </section>
  );
}
