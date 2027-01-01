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
  cover_path: string | null;
  banner_url?: string | null;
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

  // Show only galleries this account has opened through their private link.
  const { data: accessRows, error: accessError } = await admin
    .from("gallery_link_access")
    .select("event_id,owner_id")
    .eq("user_id", user.id);

  if (accessError) {
    throw new Error("Unable to load your gallery access.");
  }

  const allowedEventIds = [...new Set(
    (accessRows ?? []).map((row) => row.event_id)
  )];

  let events: EventRecord[] = [];

  if (allowedEventIds.length > 0) {
    const { data: eventRows, error: eventError } = await admin
      .from("events")
      .select("id,owner_id,title,event_date,venue,cover_path")
      .in("id", allowedEventIds)
      .eq("status", "published");

    if (eventError) {
      throw new Error("Unable to load your event library.");
    }

    const allowedPairs = new Set(
      (accessRows ?? []).map(
        (row) => `${row.event_id}:${row.owner_id}`
      )
    );

    const permittedEvents = ((eventRows ?? []) as EventRecord[]).filter(
      (event) => allowedPairs.has(`${event.id}:${event.owner_id}`)
    );

    events = await Promise.all(
      permittedEvents.map(async (event) => {
        const { data } = event.cover_path
          ? await admin.storage
              .from("event-media")
              .createSignedUrl(event.cover_path, 3600)
          : { data: null };

        return {
          ...event,
          banner_url: data?.signedUrl ?? null,
        };
      })
    );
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
          Your event galleries, gathered in one place.
        </p>

        {events.length === 0 ? (
          <div style={{ padding: "32px 0" }}>
            <h2>No event galleries yet</h2>
            <p className="muted">
              Open a private event gallery link to add that collection to your library.
            </p>
          </div>
        ) : (
          <div className="client-event-grid">
            {events.map((event) => (
              <article className="panel" key={event.id}>
                {event.banner_url && (
                  <div
                    style={{
                      width: "100%",
                      aspectRatio: "16 / 9",
                      overflow: "hidden",
                      borderRadius: "12px",
                      marginBottom: "18px",
                    }}
                  >
                    <Image
                      src={event.banner_url}
                      alt={`${event.title} event banner`}
                      width={1200}
                      height={675}
                      unoptimized
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  </div>
                )}
                <p className="eyebrow">PRIVATE EVENT</p>
                <h2>{event.title}</h2>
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
