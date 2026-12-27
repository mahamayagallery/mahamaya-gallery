"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteEventAction, updateEventStatusAction } from "@/app/actions";

export function EventActions({
  eventId,
  status,
}: {
  eventId: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function setStatus(next: "draft" | "published" | "archived") {
    setBusy(true);
    setMessage("");

    try {
      const result = await updateEventStatusAction(eventId, next);
      if (!result.ok) {
        setMessage(result.error || "Could not update event status.");
      } else {
        setMessage(`Event ${next}.`);
        router.refresh();
      }
    } catch {
      setMessage("Something went wrong while updating the event.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this event and its media records? This cannot be undone.")) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const result = await deleteEventAction(eventId);

      if (!result.ok) {
        setMessage(result.error || "Could not delete this event.");
        setBusy(false);
        return;
      }

      router.push("/studio/events");
      router.refresh();
    } catch {
      setMessage("Something went wrong while deleting the event.");
      setBusy(false);
    }
  }

  return (
    <div className="event-actions">
      <div className="button-row">
        {status !== "published" && (
          <button
            className="button button-gold"
            disabled={busy}
            onClick={() => void setStatus("published")}
          >
            Publish gallery
          </button>
        )}

        {status !== "draft" && (
          <button
            className="button button-quiet"
            disabled={busy}
            onClick={() => void setStatus("draft")}
          >
            Set to draft
          </button>
        )}

        {status !== "archived" && (
          <button
            className="button button-quiet"
            disabled={busy}
            onClick={() => void setStatus("archived")}
          >
            Archive
          </button>
        )}
      </div>

      <button className="danger-link" disabled={busy} onClick={() => void remove()}>
        Delete event
      </button>

      {message && <p className="hint">{message}</p>}
    </div>
  );
}
