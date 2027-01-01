
"use client";

import { useState, useTransition } from "react";
import { createClientInvitationAction } from "@/app/actions";

type Client = {
  id: string;
  full_name: string;
  email: string | null;
};

type Event = {
  id: string;
  title: string;
  event_date: string | null;
};

export default function ClientInvitationForm({
  clients,
  events,
}: {
  clients: Client[];
  events: Event[];
}) {
  const [clientId, setClientId] = useState("");
  const [eventId, setEventId] = useState("");
  const [invitationUrl, setInvitationUrl] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function generateInvitation() {
    setError("");
    setInvitationUrl("");
    setCopied(false);

    const formData = new FormData();
    formData.set("client_id", clientId);
    formData.set("event_id", eventId);

    startTransition(async () => {
      try {
        const result = await createClientInvitationAction(formData);

        if (!result?.ok || !result.invitationUrl) {
          throw new Error("Could not generate the invitation.");
        }

        setInvitationUrl(result.invitationUrl);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      }
    });
  }

  async function copyInvitation() {
    try {
      await navigator.clipboard.writeText(invitationUrl);
      setCopied(true);
    } catch {
      setError("Could not copy automatically. Please copy the link manually.");
    }
  }

  return (
    <div className="form-stack">
      <label>
        Select client
        <select
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          required
        >
          <option value="">Choose a client</option>
          {clients.map((client) => (
            <option
              key={client.id}
              value={client.id}
              disabled={!client.email}
            >
              {client.full_name}
              {client.email ? ` (${client.email})` : " — Add email first"}
            </option>
          ))}
        </select>
      </label>

      <label>
        Select event
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          required
        >
          <option value="">Choose an event</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title}
              {event.event_date ? ` — ${event.event_date}` : ""}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        className="button button-gold"
        disabled={!clientId || !eventId || isPending}
        onClick={generateInvitation}
      >
        {isPending ? "Generating..." : "Generate invitation"}
      </button>

      {error && <p className="small">{error}</p>}

      {invitationUrl && (
        <div className="panel">
          <p className="eyebrow">INVITATION READY</p>
          <p className="small muted">
            This private link expires in 7 days.
          </p>

          <input
            value={invitationUrl}
            readOnly
            aria-label="Client invitation link"
          />

          <button
            type="button"
            className="button button-gold"
            onClick={copyInvitation}
          >
            {copied ? "Copied!" : "Copy invitation link"}
          </button>
        </div>
      )}
    </div>
  );
}
