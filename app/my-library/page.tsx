import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type EventRecord = {
  id: string; owner_id: string; title: string;
  event_date: string | null; venue: string | null;
  cover_path: string | null; banner_url?: string | null;
};

export default async function MyLibraryPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/client/login");
  if (!user.email_confirmed_at) redirect("/client/login?error=verify-email");

  const admin = createAdminClient();
  const { data: accessRows, error: accessError } = await admin
    .from("gallery_link_access").select("event_id,owner_id").eq("user_id", user.id);
  if (accessError) throw new Error("Unable to load your gallery access.");

  const allowedIds = [...new Set((accessRows ?? []).map(row => row.event_id))];
  let events: EventRecord[] = [];

  if (allowedIds.length) {
    const { data, error } = await admin.from("events")
      .select("id,owner_id,title,event_date,venue,cover_path")
      .in("id", allowedIds).eq("status", "published");
    if (error) throw new Error("Unable to load your event library.");

    const pairs = new Set((accessRows ?? []).map(row => `${row.event_id}:${row.owner_id}`));
    const permitted = ((data ?? []) as EventRecord[]).filter(e => pairs.has(`${e.id}:${e.owner_id}`));
    events = await Promise.all(permitted.map(async event => {
      const { data: signed } = event.cover_path
        ? await admin.storage.from("event-media").createSignedUrl(event.cover_path, 3600)
        : { data: null };
      return { ...event, banner_url: signed?.signedUrl ?? null };
    }));
  }

  return (
    <main className="client-library">
      <header className="library-masthead">
        <span>MAHAMAYA STUDIO</span>
        <Link href="/" aria-label="Return to Mahamaya Studio" className="library-logo-link"><Image src="/media/mahamaya-studio-logo.webp" alt="Mahamaya Studio logo" width={180} height={70} priority/></Link>
        <span>MAHAMAYA GALLERY</span>
      </header>
      <div className="library-rule"/>
      <div className="library-toolbar">
        <p>YOUR PRIVATE COLLECTIONS</p>
        <form action="/api/client/logout" method="post">
          <button className="button button-quiet" type="submit">Sign out</button>
        </form>
      </div>
      {events.length === 0 ? (
        <section className="library-empty"><p className="eyebrow">YOUR LIBRARY</p><h1>Your memories will appear here.</h1><p>Open a private event gallery link to add that collection to your library.</p></section>
      ) : (
        <div className="library-events">
          {events.map(event => (
            <article className="library-event" key={event.id}>
              <div className="library-banner" style={event.banner_url ? {backgroundImage:`linear-gradient(to bottom, transparent 35%, rgba(0,0,0,.35) 65%, #000 100%),url("${event.banner_url}")`, backgroundSize:"cover", backgroundPosition:"center"} : undefined}>
                <div className="library-banner-copy">
                  <p className="eyebrow">A PRIVATE MAHAMAYA COLLECTION</p>
                  <h1>{event.title}</h1>
                  <p>{[event.event_date ? new Date(`${event.event_date}T00:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"}) : null,event.venue].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <div className="library-dive"><span>Every photograph, a moment worth keeping.</span><Link className="button button-gold" href={`/my-library/${event.id}`}>Dive into collection <span aria-hidden="true">↗</span></Link></div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
