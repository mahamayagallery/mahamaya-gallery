import { Film, ImagePlus, Pencil, Trash2 } from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import { StudioFilm } from '../../data/studioContent';
import { extractYoutubeVideoId, isValidImageUpload } from '../../utils/studioLogic';

interface AdminFilmsTabProps {
  verifiedPin: string;
  films: StudioFilm[];
  onUpdated: (films: StudioFilm[]) => void;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function AdminFilmsTab({
  verifiedPin,
  films,
  onUpdated,
  onStatus,
  onError,
}: AdminFilmsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [couple, setCouple] = useState('');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [format, setFormat] = useState('4K Wedding Cinema');
  const [duration, setDuration] = useState('03:45');
  const [location, setLocation] = useState('Puri, Odisha');
  const [description, setDescription] = useState('');
  const [thumbDataUrl, setThumbDataUrl] = useState('');
  const [thumbPreview, setThumbPreview] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCouple('');
    setYoutubeInput('');
    setFormat('4K Wedding Cinema');
    setDuration('03:45');
    setLocation('Puri, Odisha');
    setDescription('');
    setThumbDataUrl('');
    setThumbPreview('');
  };

  const handleThumbChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = isValidImageUpload(file.type, file.size);
    if (!check.valid) {
      onError(check.error || 'Invalid cover image.');
      return;
    }
    const url = await readFileAsDataUrl(file);
    setThumbDataUrl(url);
    setThumbPreview(url);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const youtubeId = extractYoutubeVideoId(youtubeInput);
    if (!title.trim() || !youtubeId) {
      onError('Please enter a film title and YouTube video link or ID.');
      return;
    }
    setSaving(true);
    try {
      const endpoint = editingId ? `/api/admin/films/${editingId}` : '/api/admin/films';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify({
          title: title.trim(),
          couple: couple.trim() || 'Featured Couple',
          youtubeId,
          format: format.trim(),
          duration: duration.trim(),
          location: location.trim(),
          description: description.trim(),
          thumbnailDataUrl: thumbDataUrl || undefined,
        }),
      });
      const data = (await res.json()) as { films?: StudioFilm[]; error?: string };
      if (!res.ok || !data.films) {
        throw new Error(data.error || 'Could not save film.');
      }
      onUpdated(data.films);
      onStatus(editingId ? 'Wedding film updated live.' : 'New wedding film added live.');
      resetForm();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save film.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/films/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': verifiedPin },
    });
    const data = (await res.json()) as { films?: StudioFilm[]; error?: string };
    if (!res.ok || !data.films) {
      onError(data.error || 'Could not delete film.');
      return;
    }
    onUpdated(data.films);
    onStatus('Film removed from catalog.');
    if (editingId === id) resetForm();
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-white/10 bg-[#101014] p-5 lg:col-span-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl font-semibold">
            {editingId ? 'Edit Wedding Film' : 'Add Wedding Film'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#A39E93] hover:text-[#F5F2EB] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs text-[#D5D0C5]">Film Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Subham Weds Priyanka — 4K Highlight"
            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
          />
        </div>

        <div>
          <label className="block text-xs text-[#D5D0C5]">YouTube Link or Video ID *</label>
          <input
            type="text"
            required
            value={youtubeInput}
            onChange={(e) => setYoutubeInput(e.target.value)}
            placeholder="https://youtu.be/... or _Ddznk_oZTg"
            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs font-mono text-[#F5F2EB]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#D5D0C5]">Couple Names</label>
            <input
              type="text"
              value={couple}
              onChange={(e) => setCouple(e.target.value)}
              placeholder="e.g. Padmaja & Balram"
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#D5D0C5]">Format</label>
            <input
              type="text"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              placeholder="4K Wedding Cinema"
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#D5D0C5]">Duration</label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="03:45"
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs font-mono text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#D5D0C5]">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#D5D0C5]">Story Synopsis</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description shown on the Films Page theater player..."
            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
          />
        </div>

        <div>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#070709] px-3 py-3 text-xs text-[#D5D0C5] hover:border-[#D4A853]">
            <ImagePlus className="h-4 w-4 text-[#D4A853]" />
            <span>{thumbPreview ? 'Replace Cover Thumbnail' : 'Upload Custom Poster (Optional)'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleThumbChange}
              className="sr-only"
            />
          </label>
          {thumbPreview && (
            <img
              src={thumbPreview}
              alt="Film poster preview"
              className="mt-2 h-24 w-full rounded-md object-cover"
            />
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-md bg-[#D4A853] px-4 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving Film...' : editingId ? 'Update Film' : 'Publish Film'}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        <p className="text-xs text-[#A39E93]">
          Films appear in both the homepage cinema player and the dedicated Films Page.
        </p>
        <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
          {films.map((film) => (
            <div
              key={film.id}
              className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#101014] p-3"
            >
              <img
                src={film.thumbnail}
                alt={film.title}
                className="h-14 w-24 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#F5F2EB]">{film.title}</p>
                <p className="truncate text-xs text-[#A39E93]">
                  {film.format} · {film.duration} · {film.location}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(film.id);
                    setTitle(film.title);
                    setCouple(film.couple);
                    setYoutubeInput(film.youtubeId);
                    setFormat(film.format);
                    setDuration(film.duration);
                    setLocation(film.location);
                    setDescription(film.description || '');
                    setThumbPreview(film.thumbnail);
                    setThumbDataUrl('');
                  }}
                  aria-label={`Edit film ${film.title}`}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F2EB] hover:border-[#D4A853] hover:text-[#D4A853] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(film.id)}
                  aria-label={`Delete film ${film.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 text-[#A39E93] hover:border-rose-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {films.length === 0 && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-[#101014] p-8 text-center text-xs text-[#A39E93]">
              <Film className="h-5 w-5 text-[#D4A853]" />
              <span>No films yet. Add your first wedding reel on the left.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
