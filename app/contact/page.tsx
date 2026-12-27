import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { submitInquiryAction } from "@/app/actions";
export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;
  return <main className="auth-screen"><Link className="brand auth-brand" href="/"><span className="brand-mark">M</span><span>MAHAMAYA <i>GALLERY</i></span></Link><section className="auth-card contact-card"><p className="eyebrow">BEGIN YOUR STORY</p><h1>Let&apos;s talk <em>photography.</em></h1><p className="muted">Share a few details and we&apos;ll be in touch.</p>{sent === "1" ? <div className="success-box">Thank you. Your enquiry has been received.</div> : <form action={submitInquiryAction} className="form-stack"><label>Your name<input name="name" required minLength={2}/></label><label>Email<input name="email" type="email" required/></label><label>Phone (optional)<input name="phone"/></label><label>Event type<input name="event_type" placeholder="Wedding, reception, engagement..."/></label><label>Event date<input name="event_date" type="date"/></label><label>Tell us a little more<textarea name="message" rows={4}/></label><button className="button button-gold">Send enquiry</button></form>}<Link className="text-link" href="/"><ArrowLeft size={14}/> Back to website</Link></section></main>;
}
