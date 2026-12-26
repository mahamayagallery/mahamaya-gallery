import Link from "next/link";
import { Plus } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { formatDate } from "@/lib/format";
export default async function EventsPage() {
 const { supabase } = await requireOwner();
 const { data: events } = await supabase.from("events").select("id,title,event_date,status,slug,venue,created_at").order("created_at",{ascending:false});
 return <main className="studio-main"><header className="studio-top"><div><p className="eyebrow">EVENT MANAGEMENT</p><h1>Your events</h1><p className="muted small">Every celebration, organised in one place.</p></div><Link className="button button-gold" href="/studio/events/new"><Plus size={16}/> Create event</Link></header><section className="panel"><div className="panel-heading"><h2>All events <span className="count-pill">{events?.length ?? 0}</span></h2></div>{events?.length ? <div className="event-list">{events.map(event => <Link className="event-row" href={`/studio/events/${event.id}`} key={event.id}><div className="event-thumb">✦</div><div className="event-info"><strong>{event.title}</strong><span>{formatDate(event.event_date)} · {event.venue || "Venue not set"} · {event.slug}</span></div><span className={`status ${event.status}`}>{event.status}</span></Link>)}</div> : <div className="empty-state"><p>Your first event will appear here.</p><Link className="button button-gold" href="/studio/events/new">Create your first event</Link></div>}</section></main>;
}
