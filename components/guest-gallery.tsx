"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Download, Heart, Image as ImageIcon, Search, X } from "lucide-react";

type GuestPhoto = {
  id: string;
  name: string;
  kind: string;
  url: string;
  downloadUrl: string;
};

type GuestFolder = {
  id: string;
  name: string;
  total: number;
};

type SortMode = "original" | "name-asc" | "name-desc";

const listeners = new Set<() => void>();

function storageKey(scope: string) {
  return `mg-favs-${scope}`;
}

function getSnapshot(scope: string) {
  if (typeof window === "undefined") return "[]";
  return localStorage.getItem(storageKey(scope)) || "[]";
}

function getServerSnapshot() {
  return "[]";
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function saveFavourites(scope: string, favourites: string[]) {
  localStorage.setItem(storageKey(scope), JSON.stringify(favourites));
  listeners.forEach((callback) => callback());
}

export function GuestGallery({
  slug,
  eventId,
  basePath,
  photos,
  folders = [],
  selectedFolder,
  page,
  total,
  pageSize = 60,
}: {
  slug?: string;
  eventId?: string;
  basePath?: string;
  photos: GuestPhoto[];
  folders?: GuestFolder[];
  selectedFolder?: string;
  page: number;
  total: number;
  pageSize?: number;
}) {
  const scope = slug || eventId || "gallery";
  const collectionPath =
    basePath || (slug ? `/g/${slug}` : eventId ? `/my-library/${eventId}` : "/my-library");

  const snapshot = useSyncExternalStore(
    subscribe,
    () => getSnapshot(scope),
    getServerSnapshot
  );

  const [search, setSearch] = useState("");
  const [showFavourites, setShowFavourites] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortMode, setSortMode] = useState<SortMode>("original");
  const [previewPhoto, setPreviewPhoto] = useState<GuestPhoto | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  const favourites = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(snapshot);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];
    } catch {
      return [];
    }
  }, [snapshot]);

  const visiblePhotos = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = photos.filter((photo) => {
      return (
        (!query || photo.name.toLowerCase().includes(query)) &&
        (!showFavourites || favourites.includes(photo.id))
      );
    });

    if (sortMode === "name-asc") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortMode === "name-desc") {
      result.sort((a, b) => b.name.localeCompare(a.name));
    }

    return result;
  }, [photos, search, showFavourites, favourites, sortMode]);

  const previewIndex = previewPhoto
    ? visiblePhotos.findIndex((photo) => photo.id === previewPhoto.id)
    : -1;

  function toggleFavourite(id: string) {
    const next = favourites.includes(id)
      ? favourites.filter((item) => item !== id)
      : [...favourites, id];

    saveFavourites(scope, next);
  }

  function movePreview(direction: -1 | 1) {
    if (previewIndex < 0 || visiblePhotos.length < 2) return;

    const nextIndex =
      (previewIndex + direction + visiblePhotos.length) % visiblePhotos.length;

    setPreviewPhoto(visiblePhotos[nextIndex]);
  }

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
          return visiblePhotos[
            (index - 1 + visiblePhotos.length) % visiblePhotos.length
          ] ?? current;
        });
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewPhoto, visiblePhotos]);

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  function selectAllVisible() {
    setSelectedIds((current) => {
      const ids = visiblePhotos.map((photo) => photo.id);
      return ids.every((id) => current.includes(id))
        ? current.filter((id) => !ids.includes(id))
        : [...new Set([...current, ...ids])];
    });
  }

  async function downloadZip(photoIds?: string[]) {
    if (!selectedFolder || downloading) return;
    setDownloading(true);
    setDownloadError("");

    try {
      const response = await fetch("/api/guest/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(slug ? { slug } : {}),
          ...(eventId ? { eventId } : {}),
          folderId: selectedFolder,
          photoIds: photoIds ?? null,
        }),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Download could not be prepared.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${folders.find((folder) => folder.id === selectedFolder)?.name || "gallery"}.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      if (photoIds) setSelectedIds([]);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "Download failed.");
    } finally {
      setDownloading(false);
    }
  }

  function folderHref(folderId: string) {
    const params = new URLSearchParams();
    params.set("folder", folderId);
    return `${collectionPath}?${params.toString()}`;
  }

  function pageHref(nextPage: number) {
    const params = new URLSearchParams();
    if (selectedFolder) params.set("folder", selectedFolder);
    params.set("page", String(nextPage));
    return `${collectionPath}?${params.toString()}`;
  }

  return (
    <section className="guest-gallery guest-gallery-v2">
      {folders.length > 0 && (
        <div className="guest-collections">
          <div className="guest-collections-heading">
            <div>
              <p className="eyebrow">EXPLORE THE EVENT</p>
              <h2>Collections</h2>
            </div>
            <span>{folders.length} collections</span>
          </div>

          <div className="guest-collection-list">
            {folders.map((folder) => (
              <Link
                key={folder.id}
                href={folderHref(folder.id)}
                className={`guest-collection-chip ${
                  selectedFolder === folder.id ? "active" : ""
                }`}
                aria-current={selectedFolder === folder.id ? "page" : undefined}
              >
                <span>{folder.name}</span>
                <span>{folder.total}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {!folders.length && !photos.length ? (
        <section className="guest-empty">
          <ImageIcon size={28} />
          <h2>Your photographs are on their way.</h2>
          <p>The event host has not uploaded any media yet.</p>
        </section>
      ) : (
        <>
          <div className="guest-gallery-head">
            <div>
              <p className="eyebrow">THE COLLECTION</p>
              <h2>
                {folders.find((folder) => folder.id === selectedFolder)?.name ||
                  "Your memories"}
              </h2>
              <p className="guest-collection-subtitle">
                {total} photographs · A collection made to revisit.
              </p>
            </div>

            <button
              type="button"
              className={`guest-favourites-filter ${
                showFavourites ? "active" : ""
              }`}
              onClick={() => setShowFavourites((value) => !value)}
              aria-pressed={showFavourites}
            >
              <Heart size={16} fill={showFavourites ? "currentColor" : "none"} />
              {favourites.length} favourites
            </button>
          </div>

          <div className="guest-gallery-toolbar">
            <label className="guest-gallery-search">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search photographs..."
                aria-label="Search photographs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </label>

            <select
              value={sortMode}
              onChange={(event) =>
                setSortMode(event.target.value as SortMode)
              }
              aria-label="Sort photographs"
            >
              <option value="original">Original order</option>
              <option value="name-asc">Name: A to Z</option>
              <option value="name-desc">Name: Z to A</option>
            </select>

            <div className="guest-view-toggle" aria-label="Gallery layout">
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

          <div className="guest-results-count">
            Showing {visiblePhotos.length} of {photos.length} photographs on this page
          </div>
          <div className="guest-bulk-toolbar">
            <label className="guest-select-all">
              <input
                type="checkbox"
                checked={visiblePhotos.length > 0 && visiblePhotos.every((photo) => selectedIds.includes(photo.id))}
                onChange={selectAllVisible}
              />
              Select all on this page
            </label>
            <div className="guest-bulk-actions">
              <span>{selectedIds.length} selected</span>
              <button
                type="button"
                className="button button-quiet"
                disabled={!selectedIds.length || downloading}
                onClick={() => downloadZip(selectedIds)}
              >
                <Download size={15} />
                {downloading ? "Preparing ZIP..." : "Download selected"}
              </button>
              <button
                type="button"
                className="button button-gold"
                disabled={!total || downloading}
                onClick={() => downloadZip()}
              >
                <Download size={15} />
                Download folder
              </button>
            </div>
          </div>
          {downloadError && <p className="guest-download-error" role="alert">{downloadError}</p>}


          {visiblePhotos.length > 0 ? (
            <div
              className={`guest-photo-grid ${
                viewMode === "list" ? "guest-list-view" : ""
              }`}
            >
              {visiblePhotos.map((photo) => {
                const isFavourite = favourites.includes(photo.id);

                return (
                  <article className={`guest-photo ${selectedIds.includes(photo.id) ? "is-selected" : ""}`} key={photo.id}>
                    <label className="guest-photo-select" aria-label={`Select ${photo.name}`}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(photo.id)}
                        onChange={() => toggleSelected(photo.id)}
                      />
                    </label>
                    {photo.kind === "video" ? (
                      <video src={photo.url} controls preload="metadata" />
                    ) : photo.kind === "document" ? (
                      <a
                        className="guest-document"
                        href={photo.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ImageIcon size={28} />
                        <span>{photo.name}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="guest-photo-preview"
                        onClick={() => setPreviewPhoto(photo)}
                        aria-label={`View ${photo.name}`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.name}
                          loading="lazy"
                        />
                        <span className="guest-photo-open-hint">
                          View photograph
                        </span>
                      </button>
                    )}

                    <div className="guest-photo-caption">
                      <span title={photo.name}>{photo.name}</span>

                      <div className="guest-photo-actions">
                        <button
                          type="button"
                          aria-label={
                            isFavourite ? "Remove favourite" : "Add favourite"
                          }
                          aria-pressed={isFavourite}
                          className={
                            isFavourite ? "favourite active" : "favourite"
                          }
                          onClick={() => toggleFavourite(photo.id)}
                        >
                          <Heart
                            size={16}
                            fill={isFavourite ? "currentColor" : "none"}
                          />
                        </button>

                        {photo.downloadUrl && (
                          <a
                            href={photo.downloadUrl}
                            className="download-link"
                          >
                            <Download size={16} />
                            <span>Download</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="guest-empty guest-filter-empty">
              <Search size={25} />
              <h2>No matching photographs</h2>
              <p>Try another search or turn off the favourites filter.</p>
              <button
                type="button"
                className="button button-quiet"
                onClick={() => {
                  setSearch("");
                  setShowFavourites(false);
                }}
              >
                Clear filters
              </button>
            </div>
          )}

          <div className="gallery-pagination">
            {page > 1 ? (
              <Link className="button button-quiet" href={pageHref(page - 1)}>
                Previous
              </Link>
            ) : (
              <span />
            )}

            <span>
              Page {page} of {Math.max(1, Math.ceil(total / pageSize))} · {total} total files
            </span>

            {page * pageSize < total ? (
              <Link className="button button-quiet" href={pageHref(page + 1)}>
                Next
              </Link>
            ) : (
              <span />
            )}
          </div>
        </>
      )}

      {previewPhoto && (
        <div
          className="guest-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Photograph ${previewPhoto.name}`}
          onClick={() => setPreviewPhoto(null)}
        >
          <button
            type="button"
            className="guest-lightbox-close"
            onClick={() => setPreviewPhoto(null)}
            aria-label="Close photograph"
          >
            ×
          </button>

          {visiblePhotos.length > 1 && (
            <>
              <button
                type="button"
                className="guest-lightbox-nav previous"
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
                className="guest-lightbox-nav next"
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

          <div
            className="guest-lightbox-content"
            onClick={(event) => event.stopPropagation()}
          >
            <img src={previewPhoto.url} alt={previewPhoto.name} />

            <div className="guest-lightbox-caption">
              <span>{previewPhoto.name}</span>
              <span>{previewIndex + 1} / {visiblePhotos.length}</span>
            </div>

            {previewPhoto.downloadUrl && (
              <a
                className="button button-gold"
                href={previewPhoto.downloadUrl}
              >
                <Download size={16} /> Download photograph
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
