import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createEventAction } from "@/app/actions";
export default function NewEventPage() {
 return <main className="studio-main"><header className="studio-top"><div><p className="eyebrow">EVENT MANAGEMENT</p><h1>Create an event</h1><p className="muted small">Set up the gallery before uploading photographs.</p></div><Link className="text-link" href="/studio/events"><ArrowLeft size={14}/> Back to events</Link></header><section className="panel form-panel"><form action={createEventAction} className="form-stack"><label>Event title<input name="title" placeholder="e.g. Aditi & Rahul" required minLength={2} maxLength={100}/></label><div className="form-row"><label>Event date<input name="event_date" type="date"/></label><label>Venue<input name="venue" placeholder="City or venue name"/></label></div><label>Description<textarea name="description" rows={4} placeholder="A short description for guests"/></label><button className="button button-gold">Create event</button></form></section></main>;
}
