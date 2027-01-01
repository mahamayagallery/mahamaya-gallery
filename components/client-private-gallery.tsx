"use client";

import { useEffect, useState } from "react";
import { Download, Image as ImageIcon, LoaderCircle } from "lucide-react";

type ClientPhoto = {
  id: string;
  name: string;
  kind: string;
  url: string;
  downloadUrl: string | null;
};

export function ClientPrivateGallery({ eventId }: { eventId: string }) {
  const [photos, setPhotos] = useState<ClientPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPhotos() {
      try {
        const response = await fetch(
          `/api/client/events/${encodeURIComponent(eventId)}/photos`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to load photographs.");
        }

        if (active) {
          setPhotos(Array.isArray(result.photos) ? result.photos : []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load photographs."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPhotos();

    return () => {
      active = false;
    };
  }, [eventId]);

  if (loading) {
    return (
      <div className="guest-empty">
        <LoaderCircle className="animate-spin" size={26} />
        <p>Loading your private collection…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="guest-empty">
        <ImageIcon size={28} />
        <h2>Unable to open your collection</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <div className="guest-empty">
        <ImageIcon size={28} />
        <h2>Your photographs are being prepared.</h2>
        <p>Branded photographs will appear here when they are ready.</p>
      </div>
    );
  }

  return (
    <section className="guest-gallery">
      <div className="guest-gallery-head">
        <div>
          <p className="eyebrow">YOUR COLLECTION</p>
          <h2>{photos.length} photographs</h2>
        </div>
        <span>Private client gallery</span>
      </div>

      <div className="guest-photo-grid">
        {photos.map((photo) => (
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

            {photo.downloadUrl && (
              <div className="guest-photo-actions">
                <a href={photo.downloadUrl} className="download-link">
                  <Download size={16} />
                  <span>Download</span>
                </a>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
