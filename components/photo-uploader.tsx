"use client";

import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import {
  CloudUpload, FolderPlus, FolderUp, Layers, CheckCircle2,
  AlertCircle, X, Image as ImageIcon
} from "lucide-react";
import {
  savePhotoMetadataAction
} from "@/app/actions";
import { createGalleryFolderAction } from "@/app/actions/gallery";

const MAX_FILE_MB = 45;
const FILES_PER_FOLDER = 500;
const ACCEPTED = [
  "image/jpeg", "image/png", "image/webp",
  "video/mp4", "video/quicktime", "application/pdf"
];

type Folder = { id: string; name: string };

type Mode = "folders" | "automatic" | "direct";

export function PhotoUploader({
  eventId,
  ownerId,
  folders: initialFolders,
}: {
  eventId: string;
  ownerId: string;
  folders: Folder[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const [folders, setFolders] = useState(initialFolders);
  const [mode, setMode] = useState<Mode>("folders");
  const [folderId, setFolderId] = useState("");
  const [newFolder, setNewFolder] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState(0);
  const [currentFile, setCurrentFile] = useState("");

  async function getClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Supabase browser configuration is missing.");

    const supabase = createBrowserClient(url, key);
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user || user.id !== ownerId) {
      throw new Error("Please sign in with the owner account again.");
    }
    return { supabase, user };
  }

  async function createFolder(name: string) {
    const result = await createGalleryFolderAction({ eventId, name });
    if (!result.ok) throw new Error(result.error || "Could not create folder.");

    // Refresh the folder list from the server after creation.
    window.location.reload();
    return "";
  }

  async function uploadOne(
    file: File,
    destinationId: string,
    supabase: ReturnType<typeof createBrowserClient>,
    userId: string
  ) {
    if (!ACCEPTED.includes(file.type)) {
      throw new Error(`${file.name}: unsupported file type.`);
    }

    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      throw new Error(`${file.name}: exceeds the ${MAX_FILE_MB} MB per-file limit.`);
    }

    const safeName = file.name.normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100);

    const path = `${userId}/${eventId}/${crypto.randomUUID()}-${safeName}`;

    const { error } = await supabase.storage.from("event-media").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

    if (error) throw new Error(`${file.name}: ${error.message}`);

    const result = await savePhotoMetadataAction({
      eventId,
      objectPath: path,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      folderId: destinationId,
    });

    if (!result.ok) {
      await supabase.storage.from("event-media").remove([path]);
      throw new Error(`${file.name}: ${result.error}`);
    }
  }

  async function processFiles(
    files: File[],
    destination: (index: number) => Promise<string>,
    batchSize = 1
  ) {
    if (!files.length) return;

    setBusy(true);
    setProgress(0);
    setTotal(files.length);
    setSuccess(0);
    setErrors([]);
    setMessage("");

    const failed: string[] = [];
    let completed = 0;
    let uploaded = 0;

    try {
      const { supabase, user } = await getClient();

      for (let i = 0; i < files.length; i++) {
        setCurrentFile(files[i].name);

        try {
          const target = await destination(i);
          await uploadOne(files[i], target, supabase, user.id);
          uploaded++;
        } catch (error) {
          failed.push(error instanceof Error ? error.message : "Upload failed.");
        }

        completed++;
        setProgress(completed);
        setSuccess(uploaded);
      }

      setErrors(failed);
      setMessage(
        `${uploaded} of ${files.length} files uploaded successfully.` +
        (failed.length ? ` ${failed.length} failed.` : "")
      );

      if (uploaded) {
        setTimeout(() => window.location.reload(), 1200);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
      setCurrentFile("");
    }
  }

  function selectedFiles(list: FileList | null) {
    return Array.from(list || []);
  }

  async function uploadToFolder(list: FileList | null) {
    const files = selectedFiles(list);
    if (!folderId || !files.length) return;

    await processFiles(files, async () => folderId);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function automaticUpload(list: FileList | null) {
    const files = selectedFiles(list);
    if (!files.length) return;

    const chunks = Math.ceil(files.length / FILES_PER_FOLDER);
    const ids: string[] = [];

    await processFiles(files, async (index) => {
      const chunk = Math.floor(index / FILES_PER_FOLDER);

      while (ids.length <= chunk) {
        const number = ids.length + 1;
        const result = await createGalleryFolderAction({
          eventId,
          name: `Upload ${String(number).padStart(2, "0")}`,
        });

        if (!result.ok) throw new Error(result.error || "Could not create upload folder.");
        ids.push(result.folderId);
      }

      return ids[chunk];
    });

    if (inputRef.current) inputRef.current.value = "";
  }

  async function directFolderUpload(list: FileList | null) {
    const files = selectedFiles(list);
    if (!files.length) return;

    const relative = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath || "";
    const name = relative.split("/")[0]?.trim() || "Uploaded folder";

    setBusy(true);
    setMessage("");

    try {
      const result = await createGalleryFolderAction({ eventId, name });
      if (!result.ok) throw new Error(result.error || "Could not create folder.");

      if (!result.folderId) throw new Error("The new folder ID was not returned.");

      setBusy(false);
      await processFiles(files, async () => result.folderId);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Folder upload failed.");
      setBusy(false);
    }

    if (folderInputRef.current) folderInputRef.current.value = "";
  }

  async function addFolder() {
    const name = newFolder.trim();
    if (!name || busy) return;

    setBusy(true);
    const result = await createGalleryFolderAction({ eventId, name });

    if (!result.ok) {
      setMessage(result.error || "Could not create folder.");
      setBusy(false);
      return;
    }

    window.location.reload();
  }

  const cardStyle = (active: boolean) => ({
    padding: "18px",
    border: `1px solid ${active ? "#c9a45b" : "var(--line)"}`,
    background: active ? "rgba(201,164,91,.07)" : "#111113",
    color: "#f4eee4",
    textAlign: "left" as const,
    cursor: busy ? "not-allowed" : "pointer",
    display: "grid",
    gap: 9,
    minHeight: 135,
  });

  return (
    <section className="upload-box" style={{ display: "grid", gap: 18, textAlign: "left" }}>
      <div>
        <p className="eyebrow">UPLOAD CENTRE</p>
        <h3 style={{ margin: "5px 0" }}>Choose your upload workflow</h3>
        <p className="muted small">Organise your event photographs before making the gallery available to guests.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
        <button type="button" style={cardStyle(mode === "folders")} disabled={busy} onClick={() => setMode("folders")}>
          <FolderPlus size={24} color="#c9a45b"/>
          <strong>01 · Create folders first</strong>
          <small className="muted">Create folders, then upload files directly into your selected folder.</small>
        </button>

        <button type="button" style={cardStyle(mode === "automatic")} disabled={busy} onClick={() => setMode("automatic")}>
          <Layers size={24} color="#c9a45b"/>
          <strong>02 · Automatic distribution</strong>
          <small className="muted">Select a large collection and distribute it into numbered folders.</small>
        </button>

        <button type="button" style={cardStyle(mode === "direct")} disabled={busy} onClick={() => setMode("direct")}>
          <FolderUp size={24} color="#c9a45b"/>
          <strong>03 · Upload a folder</strong>
          <small className="muted">Choose a computer folder and use its name for the gallery folder.</small>
        </button>
      </div>

      {mode === "folders" && (
        <div style={{ border: "1px solid var(--line)", padding: 16, display: "grid", gap: 12 }}>
          <strong>Upload into an existing folder</strong>

          <select
            value={folderId}
            onChange={event => setFolderId(event.target.value)}
            disabled={busy}
            style={{ padding: 12, background: "#171719", color: "#f4eee4", border: "1px solid #49433a" }}
          >
            <option value="">Select destination folder…</option>
            {folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
          </select>

          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={newFolder}
              onChange={event => setNewFolder(event.target.value)}
              placeholder="Or create a new folder…"
              maxLength={60}
              disabled={busy}
              style={{ flex: 1, minWidth: 0 }}
            />
            <button className="button button-quiet" type="button" onClick={() => void addFolder()} disabled={busy || !newFolder.trim()}>
              <FolderPlus size={15}/> Create
            </button>
          </div>

          <input
            ref={inputRef}
            hidden
            type="file"
            accept={ACCEPTED.join(",")}
            multiple
            onChange={event => void uploadToFolder(event.target.files)}
          />

          <button className="button button-gold" type="button" disabled={busy || !folderId} onClick={() => inputRef.current?.click()}>
            <CloudUpload size={16}/> Choose photographs and media
          </button>
        </div>
      )}

      {mode === "automatic" && (
        <div style={{ border: "1px solid var(--line)", padding: 16, display: "grid", gap: 12 }}>
          <strong>Automatic folder distribution</strong>
          <p className="muted small">
            Select your photographs together. The system creates numbered folders
            containing up to {FILES_PER_FOLDER} files each. You can rename them afterwards.
          </p>
          <div className="hint">
            Example: 1,200 selected files → Upload 01 (500), Upload 02 (500), Upload 03 (200).
          </div>
          <input
            ref={inputRef}
            hidden
            type="file"
            accept={ACCEPTED.join(",")}
            multiple
            onChange={event => void automaticUpload(event.target.files)}
          />
          <button className="button button-gold" type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
            <Layers size={16}/> Select files for distribution
          </button>
        </div>
      )}

      {mode === "direct" && (
        <div style={{ border: "1px solid var(--line)", padding: 16, display: "grid", gap: 12 }}>
          <strong>Upload an entire folder</strong>
          <p className="muted small">
            Choose a folder from your computer. A gallery folder will be created
            automatically using its original name, and its selected contents will be uploaded there.
          </p>
          <input
            ref={folderInputRef}
            hidden
            type="file"
            multiple
            onChange={event => void directFolderUpload(event.target.files)}
          />
          <button
            className="button button-gold"
            type="button"
            disabled={busy}
            onClick={() => {
              folderInputRef.current?.setAttribute("webkitdirectory", "");
              folderInputRef.current?.setAttribute("directory", "");
              folderInputRef.current?.click();
            }}
          >
            <FolderUp size={16}/> Choose folder from computer
          </button>
        </div>
      )}

      {busy && (
        <div style={{ border: "1px solid var(--line)", padding: 14, display: "grid", gap: 9 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <strong>Uploading files…</strong>
            <strong>{progress}/{total}</strong>
          </div>
          <div style={{ height: 5, background: "#292929", borderRadius: 10, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${total ? progress / total * 100 : 0}%`, background: "#c9a45b" }}/>
          </div>
          <small className="muted">Current file: {currentFile}</small>
          <small className="muted">{success} uploaded successfully</small>
        </div>
      )}

      {message && (
        <div role="status" style={{ padding: 12, border: "1px solid var(--line)", whiteSpace: "pre-wrap" }}>
          {message}
        </div>
      )}

      {errors.length > 0 && (
        <div style={{ padding: 12, border: "1px solid #704747", display: "grid", gap: 6 }}>
          <strong><AlertCircle size={15}/> Files requiring attention</strong>
          {errors.map((error, index) => <small key={index}>{error}</small>)}
        </div>
      )}

      <p className="hint">
        Supported: JPG, PNG, WebP, MP4, MOV and PDF. Maximum individual file size: {MAX_FILE_MB} MB.
        Image branding and AI processing continue through the existing event pipeline.
      </p>
    </section>
  );
}
