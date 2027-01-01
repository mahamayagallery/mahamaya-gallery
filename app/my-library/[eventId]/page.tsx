import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { ClientPrivateGallery } from "@/components/client-private-gallery";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ eventId: string }>;
};

export default async function PrivateEventPage({ params }: Props) {
  const { eventId } = await params;

  if (!/^[0-9a-f-]{36}$/i.test(eventId)) {
    notFound();
  }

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

  // Confirm this account previously opened the event's private gallery link.
  const { data: access, error: accessError } = await admin
    .from("gallery_link_access")
    .select("event_id,owner_id")
    .eq("user_id", user.id)
    .eq("event_id", eventId)
    .maybeSingle();

  if (accessError || !access) {
    throw new Error(
      `Gallery access check failed. User: ${user.id}, Event: ${eventId}, Error: ${accessError?.message ?? "No access row returned"}`
    );
  }

  const { data: event, error: eventError } = await admin
    .from("events")
    .select("id,title,description,event_date,venue,status,cover_path")
    .eq("id", eventId)
    .eq("owner_id", access.owner_id)
    .maybeSingle();

  if (eventError || !event || event.status !== "published") {
    notFound();
  }

  const { data: bannerData } = event.cover_path
    ? await admin.storage
        .from("event-media")
        .createSignedUrl(event.cover_path, 3600)
    : { data: null };

  return (
    <main className="studio-main">
      <section className="panel">
        <Link href="/my-library" className="text-link">
          ← Back to my library
        </Link>

        {bannerData?.signedUrl && (
          <div
            style={{
              width: "100%",
              aspectRatio: "16 / 9",
              overflow: "hidden",
              borderRadius: "14px",
              marginTop: "24px",
              marginBottom: "24px",
            }}
          >
            <img
              src={bannerData.signedUrl}
              alt={`${event.title} event banner`}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          </div>
        )}

        <p className="eyebrow" style={{ marginTop: "32px" }}>
          YOUR PRIVATE COLLECTION
        </p>

        <h1>{event.title}</h1>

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

        {event.venue && <p className="muted">{event.venue}</p>}

        {event.description && <p>{event.description}</p>}

        <div style={{ marginTop: "40px", padding: "24px 0" }}>
          <ClientPrivateGallery eventId={event.id} />
        </div>
      </section>
    </main>
  );
}
