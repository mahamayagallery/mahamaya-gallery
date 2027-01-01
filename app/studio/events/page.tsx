import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export default async function EventsPage() {
  const { supabase } = await requireOwner();
  const { data: events } = await supabase
    .from("events")
    .select("id,title,event_date,status,slug,venue,created_at,cover_path")
    .order("created_at", { ascending: false });

  const rows = await Promise.all((events ?? []).map(async (event) => {
    const { data } = event.cover_path
      ? await supabase.storage.from("event-media").createSignedUrl(event.cover_path, 3600)
      : { data: null };
    return { ...event, coverUrl: data?.signedUrl ?? "" };
  }));

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">EVENT MANAGEMENT</p>
          <h1>Your events</h1>
          <p className="muted small">Every celebration, organised in one place.</p>
        </div>
        <Link className="button button-gold" href="/studio/events/new"><Plus size={16}/> Create event</Link>
      </header>
      <section className="panel">
        <div className="panel-heading">
          <h2>All events <span className="count-pill">{rows.length}</span></h2>
        </div>
        {rows.length ? (
          <div className="event-list">
            {rows.map(event => (
              <Link className="event-row" href={`/studio/events/${event.id}`} key={event.id}>
                <div className="event-thumb">
                  {event.coverUrl ? <Image src={event.coverUrl} alt="" width={120} height={85} unoptimized /> : "✦"}
                </div>
                <div className="event-info">
                  <strong>{event.title}</strong>
                  <span>{formatDate(event.event_date)} · {event.venue || "Venue not set"} · {event.slug}</span>
                </div>
                <span className={`status ${event.status}`}>{event.status}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>Your first event will appear here.</p>
            <Link className="button button-gold" href="/studio/events/new">Create your first event</Link>
          </div>
        )}
      </section>
    </main>
  );
}
