"use client";

import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { ImagePlus, Trash2, Upload, ZoomIn } from "lucide-react";
import { saveEventBannerAction } from "@/app/actions/event-banner";

export function EventBannerManager({
  eventId,
  ownerId,
  currentUrl,
}: {
  eventId: string;
  ownerId: string;
  currentUrl: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [localUrl, setLocalUrl] = useState("");
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function chooseFile(next: File | undefined) {
    if (!next) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type)) {
      setMessage("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (next.size > 15 * 1024 * 1024) {
      setMessage("Image must be 15 MB or smaller.");
      return;
    }
    if (localUrl) URL.revokeObjectURL(localUrl);
    setFile(next);
    setLocalUrl(URL.createObjectURL(next));
    setX(50);
    setY(50);
    setZoom(1);
    setMessage("");
  }

  async function save() {
    if (!file || !localUrl) return;
    setBusy(true);
    setMessage("");

    let uploadedPath = "";

    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (!url || !key) throw new Error("Supabase browser configuration is missing.");

      const supabase = createBrowserClient(url, key);
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user || user.id !== ownerId) {
        throw new Error("Please sign in again with the owner account.");
      }

      const image = new Image();
      image.src = localUrl;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Could not read this image."));
      });

      const width = 1920;
      const height = 1080;
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * zoom;
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      const offsetX = -(drawWidth - width) * (x / 100);
      const offsetY = -(drawHeight - height) * (y / 100);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not prepare the crop.");

      context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => result ? resolve(result) : reject(new Error("Image export failed.")),
          "image/webp",
          0.88
        );
      });

      const path = `${user.id}/${eventId}/banner/${crypto.randomUUID()}.webp`;
      uploadedPath = path;

      const { error: uploadError } = await supabase.storage
        .from("event-media")
        .upload(path, blob, {
          contentType: "image/webp",
          upsert: false,
        });

      if (uploadError) throw new Error(uploadError.message);

      const result = await saveEventBannerAction(eventId, path);
      if (!result.ok) throw new Error(result.error);

      window.location.reload();
    } catch (error) {
      if (uploadedPath) {
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
        if (url && key) {
          const supabase = createBrowserClient(url, key);
          await supabase.storage.from("event-media").remove([uploadedPath]);
        }
      }
      setMessage(error instanceof Error ? error.message : "Banner upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function removeBanner() {
    if (!window.confirm("Remove this event banner?")) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await saveEventBannerAction(eventId, null);
      if (!result.ok) throw new Error(result.error);
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove banner.");
    } finally {
      setBusy(false);
    }
  }

  const preview = localUrl || currentUrl;

  return (
    <section className="event-banner-manager">
      <div className="event-banner-heading">
        <div>
          <p className="eyebrow">EVENT COVER</p>
          <h3>Event banner</h3>
          <p className="hint">A cinematic 16:9 cover shown across your event pages.</p>
        </div>
        <ImagePlus size={22} />
      </div>

      {preview ? (
        <div className="event-banner-preview">
          <img
            src={preview}
            alt="Event banner preview"
            onLoad={(event) => {
              if (localUrl) {
                setImageSize({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight,
                });
              }
            }}
            style={localUrl && imageSize.width && imageSize.height ? (() => {
              const width = 1920;
              const height = 1080;
              const scale = Math.max(
                width / imageSize.width,
                height / imageSize.height
              ) * zoom;
              const drawWidth = imageSize.width * scale;
              const drawHeight = imageSize.height * scale;
              return {
                position: "absolute" as const,
                width: `${drawWidth / width * 100}%`,
                height: `${drawHeight / height * 100}%`,
                maxWidth: "none",
                maxHeight: "none",
                left: `${-((drawWidth - width) * x / 100) / width * 100}%`,
                top: `${-((drawHeight - height) * y / 100) / height * 100}%`,
                objectFit: "fill" as const,
                display: "block",
              };
            })() : undefined}
          />
        </div>
      ) : (
        <div className="event-banner-empty">
          <ImagePlus size={28} />
          <span>No banner added yet</span>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(event) => chooseFile(event.target.files?.[0])}
      />

      {localUrl && (
        <div className="event-banner-controls">
          <label>
            Horizontal position
            <input type="range" min="0" max="100" value={x} onChange={(e) => setX(Number(e.target.value))} />
          </label>
          <label>
            Vertical position
            <input type="range" min="0" max="100" value={y} onChange={(e) => setY(Number(e.target.value))} />
          </label>
          <label>
            <span><ZoomIn size={13} /> Zoom</span>
            <input type="range" min="1" max="2.5" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
          </label>
        </div>
      )}

      <div className="event-banner-actions">
        <button type="button" className="button button-quiet" disabled={busy} onClick={() => inputRef.current?.click()}>
          <ImagePlus size={15} /> {currentUrl || localUrl ? "Choose / replace" : "Choose image"}
        </button>
        {localUrl && (
          <button type="button" className="button button-gold" disabled={busy} onClick={() => void save()}>
            <Upload size={15} /> {busy ? "Saving…" : "Save banner"}
          </button>
        )}
        {currentUrl && !localUrl && (
          <button type="button" className="button button-quiet" disabled={busy} onClick={() => void removeBanner()}>
            <Trash2 size={15} /> {busy ? "Removing…" : "Remove"}
          </button>
        )}
        {localUrl && (
          <button type="button" className="text-link" disabled={busy} onClick={() => {
            URL.revokeObjectURL(localUrl);
            setLocalUrl("");
            setFile(null);
          }}>
            Cancel crop
          </button>
        )}
      </div>

      {message && <p className="upload-message">{message}</p>}
      <p className="hint">JPG, PNG or WebP · Maximum 15 MB · Saved as an optimised private WebP image.</p>
    </section>
  );
}
