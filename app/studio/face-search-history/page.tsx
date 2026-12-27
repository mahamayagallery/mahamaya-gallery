import { requireOwner } from "@/lib/auth";

export default async function FaceSearchHistoryPage() {
  const { supabase } = await requireOwner();
  const [{ data: records }, { data: events }] = await Promise.all([
    supabase.from("face_search_consents")
      .select("id,event_id,visitor_key,consent_version,purpose,consented_at")
      .order("consented_at", { ascending: false })
      .limit(250),
    supabase.from("events").select("id,title"),
  ]);

  const eventNames = new Map((events ?? []).map((event) => [event.id, event.title]));

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">PRIVACY & AI ACTIVITY</p>
          <h1>Face-recognition history</h1>
          <p className="muted small">Guest consent records associated with event selfie searches.</p>
        </div>
      </header>
      <section className="panel">
        <p className="eyebrow">CONSENT REGISTER</p>
        <h2>Recent records <span className="count-pill">{records?.length ?? 0}</span></h2>
        <p className="hint">The current schema records event, guest-session identifier, consent version, purpose and timestamp. It does not record a guest&apos;s real identity or retain the selfie. This page therefore shows consent activity, not a named guest directory or a record of confirmed identities.</p>
        {records?.length ? (
          <div className="event-list">
            {records.map((record) => (
              <div className="event-row" key={record.id}>
                <div className="event-thumb"><span>AI</span></div>
                <div className="event-info">
                  <strong>{eventNames.get(record.event_id) || "Deleted event"}</strong>
                  <span>{record.purpose.replaceAll("_", " ")} · Version {record.consent_version}</span>
                  <small>Session {record.visitor_key.slice(0, 8)}… · {new Date(record.consented_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="muted small">No guest face-search consent records yet.</p>}
      </section>
    </main>
  );
}
