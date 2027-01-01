"use client";

import { useState } from "react";
import { retryOriginalPhotoCleanupAction } from "@/app/actions";

export function OriginalCleanupButton({ eventId }: { eventId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function retry() {
    setBusy(true);
    setMessage("");
    try {
      const result = await retryOriginalPhotoCleanupAction({ eventId });
      setMessage(
        result.ok
          ? `Cleanup completed: ${result.deleted} original(s) deleted.`
          : result.error || "Cleanup retry failed."
      );
    } catch {
      setMessage("Cleanup retry failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-stack compact-form">
      <button
        type="button"
        className="button button-quiet"
        disabled={busy}
        onClick={retry}
      >
        {busy ? "Retrying cleanup..." : "Retry original cleanup"}
      </button>
      {message && <p className="hint" role="status">{message}</p>}
    </div>
  );
}
