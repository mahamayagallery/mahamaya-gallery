"use client";

import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { CloudUpload, FileImage } from "lucide-react";
import { savePhotoMetadataAction } from "@/app/actions";

const MAX_FILE_MB = 45;

type Folder = { id: string; name: string };

export function PhotoUploader({
  eventId,
  ownerId,
  folders,
}: {
  eventId: string;
  ownerId: string;
  folders: Folder[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [folderId, setFolderId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(files: FileList | null) {
    if (!files?.length || !folderId) return;
    setBusy(true);
    setMessage("");
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (!url || !key) throw new Error("Supabase browser configuration is missing.");
      const supabase = createBrowserClient(url, key);
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user || user.id !== ownerId) {
        throw new Error("Please sign in with the owner account again.");
      }

      let success = 0;
      const errors: string[] = [];

      for (const file of Array.from(files)) {
        if (!["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime", "application/pdf"].includes(file.type)) {
          errors.push(`Skipped unsupported file: ${file.name}`);
          continue;
        }
        if (file.size > MAX_FILE_MB * 1024 * 1024) {
          errors.push(`${file.name} exceeds the ${MAX_FILE_MB} MB upload limit.`);
          continue;
        }

        const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100);
        const path = `${user.id}/${eventId}/${crypto.randomUUID()}-${safeName}`;
        const { error } = await supabase.storage.from("event-media").upload(path, file, {
          contentType: file.type,
          upsert: false,
        });
        if (error) {
          errors.push(`${file.name}: ${error.message}`);
          continue;
        }

        const result = await savePhotoMetadataAction({
          eventId,
          objectPath: path,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          folderId,
        });

        if (!result.ok) {
          await supabase.storage.from("event-media").remove([path]);
          errors.push(`${file.name}: ${result.error}`);
          continue;
        }
        success++;
      }

      setMessage([
        `${success} file(s) uploaded to the selected folder.`,
        ...errors,
      ].filter(Boolean).join("\n"));
      if (success) window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="upload-box">
      <label style={{ display: "grid", gap: 8, width: "100%", textAlign: "left" }}>
        <strong>Choose destination folder first</strong>
        <select
          value={folderId}
          onChange={(event) => setFolderId(event.target.value)}
          disabled={busy}
          required
          style={{ padding: 12, background: "#171719", color: "#f4eee4", border: "1px solid #49433a", borderRadius: 4 }}
        >
          <option value="">Select a folder…</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>{folder.name}</option>
          ))}
        </select>
        {!folders.length && <span>Create a folder below before uploading.</span>}
      </label>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,application/pdf"
        multiple
        hidden
        onChange={(event) => void upload(event.target.files)}
      />
      <FileImage size={26} />
      <strong>Add event photographs, videos or PDF albums</strong>
      <span>Files upload directly into the selected folder. Image branding runs automatically.</span>
      <button
        className="button button-gold"
        type="button"
        disabled={busy || !folderId}
        onClick={() => inputRef.current?.click()}
      >
        <CloudUpload size={16} />
        {busy ? "Uploading…" : "Choose files"}
      </button>
      {message && <p className="upload-message" style={{ whiteSpace: "pre-line" }}>{message}</p>}
    </div>
  );
}
