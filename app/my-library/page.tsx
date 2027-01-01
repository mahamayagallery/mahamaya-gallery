import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type EventRecord = {
  id: string;
  owner_id: string;
  title: string;
  event_date: string | null;
  venue: string | null;
};

export default async function MyLibraryPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/client/login");
  }

  if (!user.email_confirmed_at) {
    redirect("/client/login?error=verify-email");
  }

  const admin = createAdminClient();

  const { data: clients, error: clientError } = await admin
    .from("clients")
    .select("id,owner_id")
    .eq("client_user_id", user.id);

  if (clientError) {
    throw new Error("Unable to load your client account.");
  }

  const clientIds = (clients ?? []).map((client) => client.id);

  let events: EventRecord[] = [];

  if (clientIds.length > 0) {
    const { data: accessRows, error: accessError } = await admin
      .from("client_event_access")
      .select("client_id,event_id,owner_id")
      .in("client_id", clientIds)
      .is("revoked_at", null);

    if (accessError) {
      throw new Error("Unable to load your event access.");
    }

    const allowedEventIds = [...new Set(
      (accessRows ?? []).map((row) => row.event_id)
    )];

    if (allowedEventIds.length > 0) {
      const { data: eventRows, error: eventError } = await admin
        .from("events")
        .select("id,owner_id,title,event_date,venue")
        .in("id", allowedEventIds);

      if (eventError) {
        throw new Error("Unable to load your event library.");
      }

      const allowedPairs = new Set(
        (accessRows ?? []).map(
          (row) => `${row.event_id}:${row.owner_id}`
        )
      );

      events = ((eventRows ?? []) as EventRecord[]).filter(
        (event) => allowedPairs.has(`${event.id}:${event.owner_id}`)
      );
    }
  }

  return (
    <main className="studio-main">
      <section className="panel">
        <div style={{ marginBottom: "24px" }}>
          <Image
            src="/media/mahamaya-studio-logo.webp"
            alt="Mahamaya Studio"
            width={240}
            height={80}
            priority
            style={{ width: "180px", height: "auto", objectFit: "contain" }}
          />
        </div>
        <h1>My private library</h1>
        <p className="muted small">
          Your invited event galleries, gathered in one place.
        </p>

        {events.length === 0 ? (
          <div style={{ padding: "32px 0" }}>
            <h2>No event galleries yet</h2>
            <p className="muted">
              When an event invitation is accepted, its gallery will appear here.
            </p>
          </div>
        ) : (
          <div className="client-event-grid">
            {events.map((event) => (
              <article className="panel" key={event.id}>
                <p className="eyebrow">PRIVATE EVENT</p>
                <h2>{event.title}</h2>
                <Link
                  href={`/my-library/${event.id}`}
                  className="button button-gold"
                  style={{ display: "inline-flex", marginTop: "16px" }}
                >
                  Open collection →
                </Link>
                <Link
                  href={`/my-library/${event.id}`}
                  className="button button-gold"
                  style={{ display: "inline-flex", marginTop: "16px" }}
                >
                  Open collection →
                </Link>
                {event.event_date && (
                  <p className="muted small">
                    {new Date(`${event.event_date}T00:00:00`).toLocaleDateString(
                      "en-IN",
                      {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }
                    )}
                  </p>
                )}
                {event.venue && (
                  <p className="muted small">{event.venue}</p>
                )}
                <p className="small muted">
                  Your access is active.
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
