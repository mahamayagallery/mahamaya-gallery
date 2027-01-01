
import { createClientAction } from "@/app/actions/create-client";
import { requireOwner } from "@/lib/auth";
import ClientInvitationForm from "@/components/client-invitation-form";

export default async function ClientsPage() {
  const { supabase } = await requireOwner();

  const [{ data: clients }, { data: events }] = await Promise.all([
    supabase
      .from("clients")
      .select("id,full_name,email,phone,notes,created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("events")
      .select("id,title,event_date,status")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">CLIENT MANAGEMENT</p>
          <h1>Your client book</h1>
          <p className="muted small">
            Manage your clients and their private event access.
          </p>
        </div>
      </header>

      <div className="dashboard-grid">
        <section className="panel">
          <p className="eyebrow">CLIENTS</p>
          <h2>Saved contacts</h2>

          {clients?.length ? (
            <div className="event-list">
              {clients.map((c) => (
                <div className="event-row" key={c.id}>
                  <div className="event-thumb">
                    <span>{c.full_name.slice(0, 1).toUpperCase()}</span>
                  </div>
                  <div className="event-info">
                    <strong>{c.full_name}</strong>
                    <span>
                      {c.email || "No email"} · {c.phone || "No phone"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted small">No clients added yet.</p>
          )}
        </section>

        <section className="panel">
          <p className="eyebrow">ADD CONTACT</p>
          <h2>New client</h2>

          <form action={createClientAction} className="form-stack">
            <label>
              Full name
              <input name="full_name" required />
            </label>
            <label>
              Email
              <input name="email" type="email" />
            </label>
            <label>
              Phone
              <input name="phone" />
            </label>
            <label>
              Notes
              <textarea name="notes" rows={4} />
            </label>
            <button className="button button-gold">Save client</button>
          </form>
        </section>
      </div>

      <section className="panel" style={{ marginTop: "24px" }}>
        <p className="eyebrow">PRIVATE CLIENT ACCESS</p>
        <h2>Share a private gallery</h2>
        <p className="muted small">
          Generate the event gallery link for an assigned client. Their verified email address is required to access the gallery.
        </p>

        <ClientInvitationForm
          clients={(clients ?? []).map((c) => ({
            id: c.id,
            full_name: c.full_name,
            email: c.email,
          }))}
          events={(events ?? []).map((e) => ({
            id: e.id,
            title: e.title,
            event_date: e.event_date,
          }))}
        />
      </section>
    </main>
  );
}
