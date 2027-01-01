import { useEffect, useState } from "react";
import { ArrowUpRight, Camera, LockKeyhole } from "lucide-react";

type PublicEvent = {
  title: string;
  slug: string;
  event_date: string | null;
  venue: string | null;
};

export function GuestEventsSection() {
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/guest-events")
      .then((response) => response.ok ? response.json() : { events: [] })
      .then((data: { events?: PublicEvent[] }) => {
        if (active) setEvents(Array.isArray(data.events) ? data.events : []);
      })
      .catch(() => { if (active) setEvents([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section id="guest-galleries" className="mx-auto max-w-[1360px] scroll-mt-24 px-6 py-24 lg:px-10">
      <div className="mb-10 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4A853]">For family & friends</p>
          <h2 className="font-display text-4xl font-semibold tracking-tight text-[#F5F2EB] md:text-5xl">Your celebration, <span className="text-[#D4A853]">remembered.</span></h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-[#A39E93]">Open your private event gallery to revisit the moments you were part of.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#A39E93]"><LockKeyhole size={15} className="text-[#D4A853]"/> Private access for invited guests</div>
      </div>

      {loading ? (
        <div className="border border-white/10 bg-white/[0.02] px-6 py-12 text-center text-sm text-[#A39E93]">Loading published galleries…</div>
      ) : events.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event, index) => (
            <a key={event.slug} href={`/g/${event.slug}`} className="group relative flex min-h-56 flex-col justify-between overflow-hidden border border-white/10 bg-[#101014] p-6 transition-colors hover:border-[#D4A853]/60">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full border border-[#D4A853]/10 transition-transform duration-500 group-hover:scale-125" />
              <div className="relative flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4A853]">Event {String(index + 1).padStart(2, "0")}</span>
                <Camera size={18} className="text-[#A39E93]" />
              </div>
              <div className="relative">
                <h3 className="font-display text-2xl font-semibold text-[#F5F2EB]">{event.title}</h3>
                <p className="mt-2 text-xs text-[#A39E93]">{[event.event_date, event.venue].filter(Boolean).join(" · ") || "Private event collection"}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#D4A853]">Open gallery <ArrowUpRight size={14}/></span>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center border border-dashed border-white/15 px-6 py-12 text-center">
          <Camera size={24} className="text-[#D4A853]"/>
          <p className="mt-4 font-display text-2xl text-[#F5F2EB]">Your private gallery will appear here.</p>
          <p className="mt-2 text-xs text-[#A39E93]">Ask your event host for the direct gallery link and access passcode.</p>
        </div>
      )}
    </section>
  );
}
