"use client";

import { useState } from "react";
import {
  assignPhotoFolderAction,
  createGalleryFolderAction,
  deleteGalleryFolderAction,
  renameGalleryFolderAction,
  setPhotoFeaturedAction,
} from "@/app/actions/gallery";

type Folder = { id: string; name: string; sort_order: number };
type Photo = {
  id: string;
  file_name: string;
  media_type: string;
  size_bytes: number | null;
  face_index_status: string | null;
  folder_id: string | null;
  is_featured: boolean;
};

export function GalleryOrganizer({
  eventId,
  photos,
  folders,
}: {
  eventId: string;
  photos: Photo[];
  folders: Folder[];
}) {
  const [newFolder, setNewFolder] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  async function run(key: string, action: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(key);
    setMessage("");
    const result = await action();
    setBusy("");
    if (!result.ok) {
      setMessage(result.error || "The change could not be saved.");
      return;
    }
    window.location.reload();
  }

  async function createFolder() {
    const name = newFolder.trim();
    if (!name) return;
    await run("create", async () => {
      const result = await createGalleryFolderAction({ eventId, name });
      if (result.ok) setNewFolder("");
      return result;
    });
  }

  async function renameFolder(folder: Folder) {
    const name = window.prompt("New folder name", folder.name);
    if (name === null || name.trim() === folder.name) return;
    await run(`rename-${folder.id}`, () =>
      renameGalleryFolderAction({ eventId, folderId: folder.id, name }),
    );
  }

  async function removeFolder(folder: Folder) {
    if (!window.confirm(`Delete "${folder.name}"? Photographs will remain in the event as Unsorted.`)) return;
    await run(`delete-${folder.id}`, () =>
      deleteGalleryFolderAction({ eventId, folderId: folder.id }),
    );
  }

  return (
    <section className="panel" style={{ marginTop: 18 }}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">GALLERY ORGANISATION</p>
          <h2>Folders & highlights <span className="count-pill">{photos.length}</span></h2>
        </div>
      </div>

      <form
        className="form-row"
        onSubmit={(event) => {
          event.preventDefault();
          void createFolder();
        }}
        style={{ alignItems: "end", marginBottom: 14 }}
      >
        <label style={{ flex: 1 }}>
          Create a folder
          <input
            value={newFolder}
            onChange={(event) => setNewFolder(event.target.value)}
            maxLength={60}
            placeholder="Example: Ceremony, Reception, Portraits"
          />
        </label>
        <button className="button button-gold" type="submit" disabled={Boolean(busy) || !newFolder.trim()}>
          {busy === "create" ? "Creating…" : "Add folder"}
        </button>
      </form>

      {folders.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
          {folders.map((folder) => (
            <div key={folder.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 10px", border: "1px solid var(--line)", background: "#fff" }}>
              <strong style={{ fontSize: 10 }}>{folder.name}</strong>
              <button className="text-link" type="button" disabled={Boolean(busy)} onClick={() => void renameFolder(folder)}>Rename</button>
              <button className="danger-link" type="button" disabled={Boolean(busy)} onClick={() => void removeFolder(folder)}>Delete</button>
            </div>
          ))}
        </div>
      )}

      {photos.length ? (
        <div className="photo-list">
          {photos.map((photo) => (
            <div className="photo-file" key={photo.id}>
              <span className="media-type">{photo.media_type.toUpperCase()}</span>
              <span style={{ flex: 1, minWidth: 120 }}>{photo.file_name}</span>
              <small>{Math.round((photo.size_bytes || 0) / 1024)} KB</small>
              {photo.media_type === "image" && (
                <small className={`face-status ${photo.face_index_status || "pending"}`}>
                  AI: {photo.face_index_status || "pending"}
                </small>
              )}
              <select
                aria-label={`Folder for ${photo.file_name}`}
                value={photo.folder_id || ""}
                disabled={Boolean(busy)}
                onChange={(event) =>
                  void run(`move-${photo.id}`, () =>
                    assignPhotoFolderAction({
                      eventId,
                      photoId: photo.id,
                      folderId: event.target.value || null,
                    }),
                  )
                }
                style={{ maxWidth: 150, padding: 6, fontSize: 10 }}
              >
                <option value="">Unsorted</option>
                {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
              </select>
              {photo.media_type === "image" && (
                <button
                  className="text-link"
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    void run(`highlight-${photo.id}`, () =>
                      setPhotoFeaturedAction({
                        eventId,
                        photoId: photo.id,
                        featured: !photo.is_featured,
                      }),
                    )
                  }
                >
                  {photo.is_featured ? "★ Highlighted" : "☆ Highlight"}
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="muted small">Upload photographs or videos to start organising this gallery.</p>
      )}
      {message && <p className="alert" role="status">{message}</p>}
      <p className="hint">Deleting a folder never deletes its photographs. Highlighting marks an image as featured; it does not affect face indexing.</p>
    </section>
  );
}
