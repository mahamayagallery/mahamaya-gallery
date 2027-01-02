import Link from "next/link";
import { ArrowUpRight, CalendarDays, Camera, ClipboardList, FileText, Plus, Users } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDate, formatINR } from "@/lib/format";

export default async function StudioHome() {
  const { supabase, user } = await requireOwner();
  const admin = createAdminClient();

  const [recentEvents, eventCount, photos, accessRows, invoices, tasks, inquiries] = await Promise.all([
    supabase.from("events").select("id,title,event_date,status,slug,cover_path")
      .eq("owner_id", user.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("events").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    supabase.from("photos").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    admin.from("gallery_link_access").select("user_id").eq("owner_id", user.id),
    supabase.from("invoices").select("id,total,status", { count: "exact" }).in("status", ["sent", "overdue"]),
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("completed", false),
    supabase.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);

  if (recentEvents.error || eventCount.error || photos.error || accessRows.error) {
    throw new Error("Unable to load studio dashboard metrics.");
  }

  const uniqueClients = new Set(
    (accessRows.data ?? []).map(row => row.user_id).filter(id => id && id !== user.id)
  );
  const eventRows = await Promise.all((recentEvents.data ?? []).map(async event => {
    const { data } = event.cover_path
      ? await supabase.storage.from("event-media").createSignedUrl(event.cover_path, 3600)
      : { data: null };
    return { ...event, coverUrl: data?.signedUrl ?? "" };
  }));
  const due = (invoices.data ?? []).reduce((sum, row) => sum + Number(row.total || 0), 0);

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div><p className="eyebrow">YOUR PRIVATE WORKSPACE</p><h1>Good to see you.</h1><p className="muted small">Signed in as {user.email}</p></div>
        <Link className="button button-gold" href="/studio/events/new"><Plus size={16}/> Create event</Link>
      </header>
      <section className="welcome"><div><p className="eyebrow">MAHAMAYA GALLERY</p><h2>Your stories, <em>beautifully kept.</em></h2><p>Manage events, organise photographs and share memories with your clients.</p></div><div className="welcome-icon"><Camera size={34}/></div></section>
      <section className="stats">
        <Stat label="EVENTS" value={String(eventCount.count ?? 0)} note="All your events"/>
        <Stat label="PHOTOGRAPHS" value={String(photos.count ?? 0)} note="Across your events"/>
        <Stat label="CLIENTS" value={String(uniqueClients.size)} note="Unique gallery visitors"/>
        <Stat label="OPEN TASKS" value={String(tasks.count ?? 0)} note="Still to complete"/>
      </section>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">RECENT WORK</p><h2>Your events</h2></div><Link className="text-link" href="/studio/events">All events <ArrowUpRight size={14}/></Link></div>
          {eventRows.length ? <div className="event-list">{eventRows.map(event => <Link className="event-row" href={`/studio/events/${event.id}`} key={event.id}><div className="event-thumb">{event.coverUrl ? <img src={event.coverUrl} alt=""/> : <CalendarDays size={19}/>}</div><div className="event-info"><strong>{event.title}</strong><span>{formatDate(event.event_date)} · {event.slug}</span></div><span className={`status ${event.status}`}>{event.status}</span></Link>)}</div> : <Empty message="No events yet. Create your first gallery." href="/studio/events/new"/>}
        </section>
        <section className="panel quick-panel"><p className="eyebrow">BUSINESS PULSE</p><h2>Keep things moving.</h2><div className="quick-stat"><span>Outstanding invoice value</span><strong>{formatINR(due)}</strong></div><div className="quick-stat"><span>New enquiries</span><strong>{inquiries.count ?? 0}</strong></div><Link className="quick-link" href="/studio/enquiries"><Users size={16}/> Review enquiries</Link><Link className="quick-link" href="/studio/invoices"><FileText size={16}/> Manage invoices</Link><Link className="quick-link" href="/studio/tasks"><ClipboardList size={16}/> View your tasks</Link></section>
      </div>
    </main>
  );
}
function Stat({label,value,note}:{label:string;value:string;note:string}) { return <div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>; }
function Empty({message,href}:{message:string;href:string}) { return <div className="empty-state"><Camera/><p>{message}</p><Link className="button button-quiet" href={href}>Get started <ArrowUpRight size={14}/></Link></div>; }
