"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createGalleryFolderAction,
  deleteGalleryFolderAction,
  renameGalleryFolderAction,
  setPhotoFeaturedAction,
  bulkUpdateGalleryPhotosAction,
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
  preview_url: string;
};

type Filter = "all" | "image" | "video" | "featured";
type SortMode = "original" | "name-asc" | "name-desc" | "largest" | "smallest";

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
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedFolder, setSelectedFolder] = useState("all");
  const [previewPhoto, setPreviewPhoto] = useState<Photo | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortMode, setSortMode] = useState<SortMode>("original");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkFolder, setBulkFolder] = useState("");


  useEffect(() => {
    if (!previewPhoto) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPreviewPhoto(null);
      if (event.key === "ArrowRight") {
        setPreviewPhoto((current) => {
          if (!current) return null;
          const index = visiblePhotos.findIndex((photo) => photo.id === current.id);
          return visiblePhotos[(index + 1) % visiblePhotos.length] ?? current;
        });
      }
      if (event.key === "ArrowLeft") {
        setPreviewPhoto((current) => {
          if (!current) return null;
          const index = visiblePhotos.findIndex((photo) => photo.id === current.id);
          return visiblePhotos[(index - 1 + visiblePhotos.length) % visiblePhotos.length] ?? current;
        });
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewPhoto]);

  const visiblePhotos = useMemo(() => {
    const query = search.trim().toLowerCase();

    return photos.filter((photo) => {
      const matchesSearch = !query || photo.file_name.toLowerCase().includes(query);
      const matchesFilter =
        filter === "all" ||
        (filter === "featured" && photo.is_featured) ||
        (filter === "image" && photo.media_type === "image") ||
        (filter === "video" && photo.media_type === "video");
      const matchesFolder =
        selectedFolder === "all" ||
        (selectedFolder === "unsorted"
          ? !photo.folder_id
          : photo.folder_id === selectedFolder);

      return matchesSearch && matchesFilter && matchesFolder;
    }).sort((a, b) => {
      switch (sortMode) {
        case "name-asc":
          return a.file_name.localeCompare(b.file_name);
        case "name-desc":
          return b.file_name.localeCompare(a.file_name);
        case "largest":
          return (b.size_bytes || 0) - (a.size_bytes || 0);
        case "smallest":
          return (a.size_bytes || 0) - (b.size_bytes || 0);
        default:
          return photos.indexOf(a) - photos.indexOf(b);
      }
    });
  }, [photos, search, filter, selectedFolder, sortMode]);

  const previewIndex = previewPhoto
    ? visiblePhotos.findIndex((photo) => photo.id === previewPhoto.id)
    : -1;

  function movePreview(direction: -1 | 1) {
    if (previewIndex < 0 || visiblePhotos.length < 2) return;
    const nextIndex = (previewIndex + direction + visiblePhotos.length) % visiblePhotos.length;
    setPreviewPhoto(visiblePhotos[nextIndex]);
  }


  async function run(
    key: string,
    action: () => Promise<{ ok: boolean; error?: string }>,
  ) {
    setBusy(key);
    setMessage("");

    try {
      const result = await action();

      if (!result.ok) {
        setMessage(result.error || "The change could not be saved.");
        return;
      }

      window.location.reload();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  function toggleVisibleSelection() {
    const ids = visiblePhotos.map((photo) => photo.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    setSelectedIds((current) =>
      allSelected
        ? current.filter((id) => !ids.includes(id))
        : [...new Set([...current, ...ids])]
    );
  }

  async function runBulk(input: { folderId?: string | null; featured?: boolean }) {
    if (!selectedIds.length || busy) return;
    const count = selectedIds.length;
    const actionName = input.folderId !== undefined
      ? "move"
      : input.featured ? "highlight" : "unhighlight";

    if (!window.confirm(
      actionName === "move"
        ? `Move ${count} selected items to the chosen folder?`
        : `${input.featured ? "Highlight" : "Remove highlight from"} ${count} selected items?`
    )) return;

    await run("bulk", async () => {
      const result = await bulkUpdateGalleryPhotosAction({
        eventId,
        photoIds: selectedIds,
        ...input,
      });
      if (result.ok) setSelectedIds([]);
      return result;
    });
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
    if (
      !window.confirm(
        `Delete "${folder.name}"? Photographs will remain in the event as Unsorted.`,
      )
    ) {
      return;
    }

    await run(`delete-${folder.id}`, () =>
      deleteGalleryFolderAction({ eventId, folderId: folder.id }),
    );
  }

  const imageCount = photos.filter((photo) => photo.media_type === "image").length;
  const videoCount = photos.filter((photo) => photo.media_type === "video").length;
  const featuredCount = photos.filter((photo) => photo.is_featured).length;

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All media", count: photos.length },
    { id: "image", label: "Photographs", count: imageCount },
    { id: "video", label: "Videos", count: videoCount },
    { id: "featured", label: "Highlights", count: featuredCount },
  ];

  return (
    <section className="gallery-manager">
      <div className="gallery-manager-heading">
        <div>
          <p className="eyebrow">GALLERY ORGANISATION</p>
          <h2>Media library <span>{photos.length}</span></h2>
          <p>Browse your uploads, organise folders and select featured photographs.</p>
        </div>
      </div>

      <div className="gallery-folder-manager">
        <div className="gallery-subheading">
          <strong>Collections</strong>
          <span>{folders.length} folders</span>
        </div>

        <form
          className="gallery-create-folder"
          onSubmit={(event) => {
            event.preventDefault();
            void createFolder();
          }}
        >
          <input
            value={newFolder}
            onChange={(event) => setNewFolder(event.target.value)}
            maxLength={60}
            placeholder="New folder name — e.g. Ceremony"
            aria-label="New folder name"
          />
          <button
            className="button button-quiet"
            type="submit"
            disabled={Boolean(busy) || !newFolder.trim()}
          >
            {busy === "create" ? "Creating…" : "+ Add folder"}
          </button>
        </form>

        <div className="gallery-folder-chips">
          <button
            type="button"
            className={`gallery-folder-chip ${selectedFolder === "all" ? "active" : ""}`}
            onClick={() => setSelectedFolder("all")}
          >
            All media <span>{photos.length}</span>
          </button>
          {folders.map((folder) => {
            const count = photos.filter((photo) => photo.folder_id === folder.id).length;

            return (
              <div
                className={`gallery-folder-chip-wrap ${selectedFolder === folder.id ? "active" : ""}`}
                key={folder.id}
              >
                <button
                  type="button"
                  className="gallery-folder-chip"
                  onClick={() => setSelectedFolder(folder.id)}
                >
                  {folder.name} <span>{count}</span>
                </button>
                <button
                  type="button"
                  className="gallery-folder-manage"
                  disabled={Boolean(busy)}
                  aria-label={`Manage ${folder.name}`}
                  onClick={() => void renameFolder(folder)}
                >
                  ···
                </button>
                <button
                  type="button"
                  className="gallery-folder-delete"
                  disabled={Boolean(busy)}
                  aria-label={`Delete ${folder.name}`}
                  onClick={() => void removeFolder(folder)}
                >
                  ×
                </button>
              </div>
            );
          })}
          <button
            type="button"
            className={`gallery-folder-chip ${selectedFolder === "unsorted" ? "active" : ""}`}
            onClick={() => setSelectedFolder("unsorted")}
          >
            Unsorted <span>{photos.filter((photo) => !photo.folder_id).length}</span>
          </button>
        </div>
      </div>

      <div className="gallery-library-toolbar">
        <div className="gallery-filter-tabs">
          {filters.map((item) => (
            <button
              type="button"
              key={item.id}
              className={filter === item.id ? "active" : ""}
              onClick={() => setFilter(item.id)}
            >
              {item.label} <span>{item.count}</span>
            </button>
          ))}
        </div>

        <input
          className="gallery-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search filenames…"
          aria-label="Search media filenames"
        />

        <select
          className="gallery-sort-select"
          value={sortMode}
          onChange={(event) => setSortMode(event.target.value as SortMode)}
          aria-label="Sort gallery"
        >
          <option value="original">Original order</option>
          <option value="name-asc">Name: A to Z</option>
          <option value="name-desc">Name: Z to A</option>
          <option value="largest">Largest first</option>
          <option value="smallest">Smallest first</option>
        </select>

        <div className="gallery-view-toggle" aria-label="Gallery layout">
          <button
            type="button"
            className={viewMode === "grid" ? "active" : ""}
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
          >
            ▦ Grid
          </button>
          <button
            type="button"
            className={viewMode === "list" ? "active" : ""}
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
          >
            ☰ List
          </button>
        </div>
      </div>

      <div className="gallery-results-heading">
        <span>
          Showing <strong>{visiblePhotos.length}</strong> of {photos.length} items
        </span>
        {(search || filter !== "all" || selectedFolder !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilter("all");
              setSelectedFolder("all");
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="gallery-bulk-toolbar">
        <label>
          <input
            type="checkbox"
            checked={visiblePhotos.length > 0 && visiblePhotos.every((photo) => selectedIds.includes(photo.id))}
            onChange={toggleVisibleSelection}
          />
          Select visible ({selectedIds.length} selected)
        </label>

        <select
          value={bulkFolder}
          onChange={(event) => setBulkFolder(event.target.value)}
          aria-label="Bulk move destination"
          disabled={!selectedIds.length || Boolean(busy)}
        >
          <option value="">Choose destination folder</option>
          <option value="__unsorted">Unsorted</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>{folder.name}</option>
          ))}
        </select>

        <button
          type="button"
          disabled={!selectedIds.length || !bulkFolder || Boolean(busy)}
          onClick={() => void runBulk({ folderId: bulkFolder === "__unsorted" ? null : bulkFolder })}
        >
          Move selected
        </button>
        <button
          type="button"
          disabled={!selectedIds.length || Boolean(busy)}
          onClick={() => void runBulk({ featured: true })}
        >
          Highlight selected
        </button>
        <button
          type="button"
          disabled={!selectedIds.length || Boolean(busy)}
          onClick={() => void runBulk({ featured: false })}
        >
          Unhighlight selected
        </button>
        <button
          type="button"
          disabled={!selectedIds.length || Boolean(busy)}
          onClick={() => setSelectedIds([])}
        >
          Clear selection
        </button>
      </div>

      {visiblePhotos.length ? (
        <div className={`gallery-media-list ${viewMode === "grid" ? "grid-view" : "list-view"}`}>
          {visiblePhotos.map((photo) => {
            const folder = folders.find((item) => item.id === photo.folder_id);

            return (
              <div className={`gallery-media-row ${selectedIds.includes(photo.id) ? "is-selected" : ""}`} key={photo.id}>
                <label className="gallery-bulk-checkbox" aria-label={`Select ${photo.file_name}`}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(photo.id)}
                    onChange={() => toggleSelected(photo.id)}
                  />
                </label>
                {photo.media_type === "image" && photo.preview_url ? (
                  <button
                    type="button"
                    className="gallery-thumbnail"
                    onClick={() => setPreviewPhoto(photo)}
                    aria-label={`Preview ${photo.file_name}`}
                  >
                    <img src={photo.preview_url} alt={photo.file_name} loading="lazy" />
                  </button>
                ) : (
                  <div className={`gallery-media-icon ${photo.media_type}`}>
                    {photo.media_type === "video" ? "VIDEO" : "PHOTO"}
                  </div>
                )}

                <div className="gallery-media-info">
                  <strong title={photo.file_name}>{photo.file_name}</strong>
                  <div className="gallery-media-meta">
                    <span>{folder?.name || "Unsorted"}</span>
                    <span>{Math.round((photo.size_bytes || 0) / 1024)} KB</span>
                    {photo.media_type === "image" && (
                      <span className={`gallery-ai-status ${photo.face_index_status || "pending"}`}>
                        AI · {photo.face_index_status || "pending"}
                      </span>
                    )}
                  </div>
                </div>

                {photo.media_type === "image" && (
                  <button
                    className={`gallery-highlight-button ${photo.is_featured ? "active" : ""}`}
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
            );
          })}
        </div>
      ) : (
        <div className="gallery-empty-results">
          <strong>No matching media</strong>
          <p>Try another search or filter, or upload more photographs.</p>
        </div>
      )}

      {previewPhoto && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewPhoto.file_name}`}
          onClick={() => setPreviewPhoto(null)}
        >
          <button
            type="button"
            className="gallery-lightbox-close"
            onClick={() => setPreviewPhoto(null)}
            aria-label="Close preview"
          >
            ×
          </button>
          {visiblePhotos.length > 1 && (
            <>
              <button
                type="button"
                className="gallery-lightbox-nav previous"
                onClick={(event) => {
                  event.stopPropagation();
                  movePreview(-1);
                }}
                aria-label="Previous photograph"
              >
                ‹
              </button>
              <button
                type="button"
                className="gallery-lightbox-nav next"
                onClick={(event) => {
                  event.stopPropagation();
                  movePreview(1);
                }}
                aria-label="Next photograph"
              >
                ›
              </button>
            </>
          )}
          <div className="gallery-lightbox-content" onClick={(event) => event.stopPropagation()}>
            <img src={previewPhoto.preview_url} alt={previewPhoto.file_name} />
            <p>{previewPhoto.file_name}</p>
            <span className="gallery-lightbox-counter">
              {previewIndex + 1} / {visiblePhotos.length} · Use ← → to navigate · Esc to close
            </span>
          </div>
        </div>
      )}

      {message && <p className="alert" role="status">{message}</p>}

      <p className="gallery-manager-footnote">
        Deleting a folder never deletes its photographs. Highlighting marks an image as
        featured; it does not affect face indexing.
      </p>
    </section>
  );
}
