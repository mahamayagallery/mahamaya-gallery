"use client";

import { useState } from "react";
import {
  Download,
  LoaderCircle,
  WandSparkles,
  Images,
} from "lucide-react";
import { generateBrandedPhotoAction } from "@/app/actions/generate-branded-photo";
import { setClientPhotoDownloadAction } from "@/app/actions/client-delivery";

type Photo = {
  id: string;
  file_name: string;
  branded_object_path: string | null;
  client_download_enabled: boolean;
};

export function ClientDeliveryManager({
  eventId,
  photos,
}: {
  eventId: string;
  ownerId: string;
  photos: Photo[];
}) {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const missing = photos.filter((photo) => !photo.branded_object_path);

  async function generate(photo: Photo) {
    setBusy(photo.id);
    setMessage("");

    try {
      const result = await generateBrandedPhotoAction({
        eventId,
        photoId: photo.id,
      });

      if (!result.ok) throw new Error(result.error);

      return true;
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : `Failed: ${photo.file_name}`
      );
      return false;
    } finally {
      setBusy("");
    }
  }

  async function generateAll() {
    if (!missing.length || busy) return;

    setBusy("bulk");
    setMessage("");
    setProgress({ done: 0, total: missing.length });

    let success = 0;
    const failed: string[] = [];

    for (let index = 0; index < missing.length; index++) {
      const photo = missing[index];

      try {
        const result = await generateBrandedPhotoAction({
          eventId,
          photoId: photo.id,
        });

        if (result.ok) {
          success++;
        } else {
          failed.push(photo.file_name);
        }
      } catch {
        failed.push(photo.file_name);
      }

      setProgress({ done: index + 1, total: missing.length });
    }

    setBusy("");
    setMessage(
      `Finished: ${success} generated, ${failed.length} failed.` +
      (failed.length ? ` Failed files: ${failed.slice(0, 5).join(", ")}` : "")
    );

    window.location.reload();
  }

  async function toggleDownload(photo: Photo) {
    setBusy(photo.id);
    setMessage("");

    try {
      const result = await setClientPhotoDownloadAction({
        eventId,
        photoId: photo.id,
        enabled: !photo.client_download_enabled,
      });

      if (!result.ok) throw new Error(result.error);

      window.location.reload();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Update failed."
      );
    } finally {
      setBusy("");
    }
  }

  if (!photos.length) {
    return <p className="muted small">Upload original photographs first.</p>;
  }

  return (
    <div className="form-stack">
      <p className="muted small">
        Generate separate watermarked copies. Original uploads remain private.
        Client downloads start disabled.
      </p>

      <button
        type="button"
        className="button button-gold"
        disabled={busy !== "" || missing.length === 0}
        onClick={() => void generateAll()}
      >
        {busy === "bulk" ? (
          <LoaderCircle size={16} className="animate-spin" />
        ) : (
          <Images size={16} />
        )}
        {busy === "bulk"
          ? `Branding ${progress.done} / ${progress.total}…`
          : `Generate all missing branded copies (${missing.length})`}
      </button>

      {busy === "bulk" && (
        <progress
          value={progress.done}
          max={Math.max(1, progress.total)}
          style={{ width: "100%" }}
        />
      )}

      {photos.map((photo) => (
        <article className="panel" key={photo.id}>
          <strong>{photo.file_name}</strong>

          <p className="muted small">
            Branded copy: {photo.branded_object_path ? "Generated" : "Not generated"}
          </p>

          <button
            type="button"
            className="button button-quiet"
            disabled={busy !== ""}
            onClick={() => void generate(photo)}
          >
            {busy === photo.id ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <WandSparkles size={15} />
            )}
            {photo.branded_object_path
              ? "Regenerate branded copy"
              : "Generate branded copy"}
          </button>

          <button
            type="button"
            className={photo.client_download_enabled ? "button button-gold" : "button button-quiet"}
            disabled={busy !== "" || !photo.branded_object_path}
            onClick={() => void toggleDownload(photo)}
          >
            <Download size={15} />
            {photo.client_download_enabled
              ? "Disable client download"
              : "Enable client download"}
          </button>
        </article>
      ))}

      {message && <p className="small">{message}</p>}
    </div>
  );
}
