import Link from "next/link";
import { ArrowUpRight, Camera, ScanFace, ShieldCheck, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  let events: { title: string; slug: string; event_date: string | null; cover_path: string | null }[] = [];
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("events").select("title,slug,event_date,cover_path").eq("status", "published").order("event_date", { ascending: false }).limit(3);
    events = data ?? [];
  } catch { /* Homepage still renders before Supabase is configured. */ }
  return <main>
    <nav className="nav wrap"><Link className="brand" href="/"><span className="brand-mark">M</span><span>MAHAMAYA <i>GALLERY</i></span></Link><div className="nav-links"><a href="#experience">Experience</a><a href="#collections">Collections</a><Link className="nav-cta" href="/login">Studio login <ArrowUpRight size={15}/></Link></div></nav>
    <section className="hero wrap"><div className="hero-copy"><p className="eyebrow"><span/> A NEW WAY TO RELIVE EVERY CELEBRATION</p><h1>Every moment.<br/><em>Everyone. Found.</em></h1><p className="hero-text">The photographs you belong in, gathered in one beautiful place. Discover, revisit and keep the moments that matter.</p><div className="hero-actions"><a className="button button-gold" href="#collections">Explore galleries <ArrowUpRight size={16}/></a><Link className="text-link" href="/contact">Plan your story <span>↗</span></Link></div><div className="hero-note"><ShieldCheck size={16}/> Private event galleries · Thoughtfully delivered</div></div><div className="hero-art"><div className="hero-photo"/><div className="photo-caption"><span>THE ART OF</span><strong>Remembering</strong><small>MAHAMAYA GALLERY</small></div><div className="hero-stamp">M<br/><small>EST. 2026</small></div></div></section>
    <section className="intro wrap" id="experience"><p className="eyebrow">MORE THAN A PHOTO GALLERY</p><h2>A celebration doesn&apos;t end<br/>when the music fades.</h2><p>It lives in the photographs, in the little moments, and in the people who made them special. Mahamaya Gallery makes those memories easier to find and share.</p></section>
    <section className="feature-band"><div className="wrap feature-grid"><div><ScanFace/><h3>Find your photographs</h3><p>Optional, consent-based selfie search helps guests discover photographs from the event they are attending.</p></div><div><Camera/><h3>One home for every event</h3><p>Beautiful, organised galleries for weddings, receptions, celebrations and every story worth keeping.</p></div><div><Sparkles/><h3>Made to be shared</h3><p>Private event access, QR-based discovery and simple downloads, with the host in control.</p></div></div></section>
    <section className="collections wrap" id="collections"><div className="section-heading"><div><p className="eyebrow">SELECTED STORIES</p><h2>Moments worth keeping.</h2></div><span>THE GALLERY · 01</span></div>{events.length ? <div className="event-grid">{events.map((event) => <Link className="event-card" href={`/g/${event.slug}`} key={event.slug}><div className="event-image event-placeholder"><Camera/><span>PRIVATE EVENT</span></div><div className="event-meta"><span>Wedding story</span><h3>{event.title}</h3><p>{event.event_date ?? "A Mahamaya Gallery event"}</p></div></Link>)}</div> : <div className="empty-public"><Camera/><p>New stories will appear here once your event galleries are published.</p></div>}</section>
    <section className="contact-strip"><div className="wrap contact-inner"><div><p className="eyebrow">LET&apos;S MAKE SOMETHING LAST</p><h2>Your story deserves to be remembered.</h2></div><Link className="button button-gold" href="/contact">Get in touch <ArrowUpRight size={16}/></Link></div></section>
    <footer className="footer"><div className="wrap footer-inner"><Link className="brand" href="/"><span className="brand-mark">M</span><span>MAHAMAYA <i>GALLERY</i></span></Link><p>Every moment deserves to be remembered.</p><span>© {new Date().getFullYear()} Mahamaya Gallery</span></div></footer>
  </main>;
}
