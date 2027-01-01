"use client";

import { useEffect, useState } from "react";

export function GuestAccessForm({ slug }: { slug: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function createSession() {
      setBusy(true);
      try {
        const response = await fetch("/api/guest/access", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ slug }),
          cache: "no-store",
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not open gallery.");
        if (active) window.location.reload();
      } catch (problem) {
        if (active) {
          setError(problem instanceof Error ? problem.message : "Please try again.");
        }
      } finally {
        if (active) setBusy(false);
      }
    }

    void createSession();
    return () => { active = false; };
  }, [slug]);

  return (
    <div className="form-stack guest-form">
      <p className="muted">{busy ? "Preparing your gallery…" : "Your gallery session could not be started."}</p>
      {error && <p className="alert">{error}</p>}
      {!busy && (
        <button className="button button-gold" onClick={() => window.location.reload()}>
          Try again
        </button>
      )}
    </div>
  );
}
