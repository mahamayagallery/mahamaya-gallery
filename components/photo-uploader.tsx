"use client";
import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { CloudUpload, FileImage } from "lucide-react";
import { savePhotoMetadataAction } from "@/app/actions";

const MAX_FILE_MB = 45;
export function PhotoUploader({ eventId, ownerId }: { eventId: string; ownerId: string }) {
 const inputRef = useRef<HTMLInputElement>(null); const [busy,setBusy] = useState(false); const [message,setMessage] = useState("");
 async function upload(files: FileList | null) {
  if (!files?.length) return;
  setBusy(true); setMessage("");
  try {
   const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
   if (!url || !key) throw new Error("Supabase browser configuration is missing.");
   const supabase = createBrowserClient(url,key);
   const { data: { user }, error: authError } = await supabase.auth.getUser();
   if (authError || !user || user.id !== ownerId) throw new Error("Please sign in with the owner account again.");
   let success = 0;
   for (const file of Array.from(files)) {
    if (!( ["image/jpeg","image/png","image/webp","video/mp4","video/quicktime","application/pdf"].includes(file.type) )) { setMessage(`Skipped unsupported file: ${file.name}`); continue; }
    if (file.size > MAX_FILE_MB * 1024 * 1024) { setMessage(`${file.name} exceeds the ${MAX_FILE_MB} MB browser-upload limit. Configure resumable storage for larger media.`); continue; }
    const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g,"-").slice(-100);
    const path = `${user.id}/${eventId}/${crypto.randomUUID()}-${safeName}`;
    const { error } = await supabase.storage.from("event-media").upload(path,file,{contentType:file.type,upsert:false});
    if (error) throw new Error(`${file.name}: ${error.message}`);
    const result = await savePhotoMetadataAction({ eventId, objectPath:path, fileName:file.name, mimeType:file.type, sizeBytes:file.size });
    if (!result.ok) { await supabase.storage.from("event-media").remove([path]); throw new Error(result.error); }
    success++;
   }
   setMessage(`${success} file(s) uploaded. Refreshing gallery list…`);
   if (success) window.location.reload();
  } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed."); }
  finally { setBusy(false); if (inputRef.current) inputRef.current.value = ""; }
 }
 return <div className="upload-box"><input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,application/pdf" multiple hidden onChange={e=>void upload(e.target.files)}/><FileImage size={26}/><strong>Add event photographs, videos or PDF albums</strong><span>Choose multiple files. Private storage · image uploads are automatically queued for cloud face indexing when AWS is configured.</span><button className="button button-gold" type="button" disabled={busy} onClick={()=>inputRef.current?.click()}><CloudUpload size={16}/>{busy ? "Uploading…" : "Choose files"}</button>{message && <p className="upload-message">{message}</p>}</div>;
}
