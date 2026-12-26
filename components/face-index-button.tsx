"use client";
import { useState } from "react";
import { ScanFace } from "lucide-react";

export function FaceIndexButton({ eventId }: { eventId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function process(retryFailed = false) {
    if (!confirm(retryFailed
      ? "Retry failed face-indexing jobs and process all pending images? Photos will be sent to Amazon Rekognition in the configured AWS region."
      : "Process all pending event photos with Amazon Rekognition? This creates event-scoped face templates in AWS.")) return;
    setBusy(true);
    setMessage("Submitting photos for cloud indexing…");
    let submitted = 0;
    let failed = 0;
    try {
      let retry = retryFailed;
      while (true) {
        const response = await fetch(`/api/admin/events/${eventId}/index-faces`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ retryFailed: retry }),
        });
        retry = false;
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not submit face-index jobs.");
        submitted += data.submitted ?? 0;
        failed += data.failed ?? 0;
        setMessage(`${submitted} submitted · ${data.remaining ?? 0} pending${data.mode === "queued" ? " · processing in AWS" : " · processing inline"}`);
        if (data.done || !data.submitted) break;
      }
      setMessage(`${submitted} photo(s) submitted for cloud face indexing. ${failed} could not be submitted. Check the status again shortly.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Face indexing could not be started.");
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    if (!confirm("Delete the event's entire AWS face collection and its local face-index/consent records? Photos themselves will remain.")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/events/${eventId}/face-index`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete the face index.");
      setMessage("AWS face collection and local face-index records deleted.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="face-index-actions">
    <button className="button button-quiet" disabled={busy} onClick={() => void process(false)}><ScanFace size={14}/>{busy ? "Working…" : "Process pending photos"}</button>
    <button className="danger-link" disabled={busy} onClick={() => void process(true)}>Retry failed photos</button>
    <button className="danger-link" disabled={busy} onClick={() => void clear()}>Delete event face index</button>
    {message && <p className="hint">{message}</p>}
  </div>;
}
