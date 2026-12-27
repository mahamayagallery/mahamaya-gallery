"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Download, Heart, Image as ImageIcon } from "lucide-react";

type GuestPhoto = {
  id: string;
  name: string;
  kind: string;
  url: string;
  downloadUrl: string;
};

const listeners = new Set<() => void>();

function storageKey(slug: string) {
  return `mg-favs-${slug}`;
}

function getSnapshot(slug: string) {
  if (typeof window === "undefined") return "[]";
  return localStorage.getItem(storageKey(slug)) || "[]";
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

function saveFavourites(slug: string, favourites: string[]) {
  localStorage.setItem(storageKey(slug), JSON.stringify(favourites));
  listeners.forEach((callback) => callback());
}

export function GuestGallery({
  slug,
  photos,
  page,
  total,
}: {
  slug: string;
  photos: GuestPhoto[];
  page: number;
  total: number;
}) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => getSnapshot(slug),
    getServerSnapshot
  );

  let favourites: string[] = [];
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (Array.isArray(parsed)) {
      favourites = parsed.filter(
        (item): item is string => typeof item === "string"
      );
    }
  } catch {
    favourites = [];
  }

  function toggle(id: string) {
    const next = favourites.includes(id)
      ? favourites.filter((item) => item !== id)
      : [...favourites, id];

    saveFavourites(slug, next);
  }

  if (!photos.length) {
    return (
      <section className="guest-empty">
        <ImageIcon size={28} />
        <h2>Your photographs are on their way.</h2>
        <p>The event host has not uploaded any media yet.</p>
      </section>
    );
  }

  return (
    <section className="guest-gallery">
      <div className="guest-gallery-head">
        <div>
          <p className="eyebrow">THE COLLECTION</p>
          <h2>{photos.length} memories</h2>
        </div>
        <span>{favourites.length} favourites on this device</span>
      </div>

      <div className="guest-photo-grid">
        {photos.map((photo) => {
          const isFavourite = favourites.includes(photo.id);

          return (
            <article className="guest-photo" key={photo.id}>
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
                <a href={photo.url} target="_blank" rel="noreferrer">
                  <img src={photo.url} alt={photo.name} loading="lazy" />
                </a>
              )}

              <div className="guest-photo-actions">
                <button
                  aria-label={isFavourite ? "Remove favourite" : "Add favourite"}
                  className={isFavourite ? "favourite active" : "favourite"}
                  onClick={() => toggle(photo.id)}
                >
                  <Heart
                    size={16}
                    fill={isFavourite ? "currentColor" : "none"}
                  />
                </button>

                {photo.downloadUrl && (
                  <a href={photo.downloadUrl} className="download-link">
                    <Download size={16} />
                    <span>Download</span>
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="gallery-pagination">
        {page > 1 ? (
          <Link className="button button-quiet" href={`/g/${slug}?page=${page - 1}`}>
            Previous
          </Link>
        ) : (
          <span />
        )}

        <span>
          Page {page} of {Math.max(1, Math.ceil(total / 60))} · {total} total files
        </span>

        {page * 60 < total ? (
          <Link className="button button-quiet" href={`/g/${slug}?page=${page + 1}`}>
            Next
          </Link>
        ) : (
          <span />
        )}
      </div>
    </section>
  );
}
