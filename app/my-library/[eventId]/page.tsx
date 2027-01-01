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

  const { data: clients, error: clientError } = await admin
    .from("clients")
    .select("id,owner_id")
    .eq("client_user_id", user.id);

  if (clientError) {
    throw new Error("Unable to verify your client account.");
  }

  const clientIds = (clients ?? []).map((client) => client.id);

  if (clientIds.length === 0) {
    notFound();
  }

  const { data: access, error: accessError } = await admin
    .from("client_event_access")
    .select("event_id,owner_id")
    .in("client_id", clientIds)
    .eq("event_id", eventId)
    .is("revoked_at", null)
    .maybeSingle();

  if (accessError || !access) {
    notFound();
  }

  const { data: event, error: eventError } = await admin
    .from("events")
    .select("id,title,description,event_date,venue,status")
    .eq("id", eventId)
    .eq("owner_id", access.owner_id)
    .maybeSingle();

  if (eventError || !event || event.status !== "published") {
    notFound();
  }

  return (
    <main className="studio-main">
      <section className="panel">
        <Link href="/my-library" className="text-link">
          ← Back to my library
        </Link>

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
