import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import { guestCookieName, verifyGuestToken } from "@/lib/guest-token";
import { GuestAccessForm } from "@/components/guest-access-form";
import { GuestGallery } from "@/components/guest-gallery";
import { FaceSearch } from "@/components/face-search";
import { faceSearchConfigured } from "@/lib/face-recognition";
import { formatDate } from "@/lib/format";
export const dynamic = "force-dynamic";
export default async function GuestPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{page?:string}>}) {
 const {slug}=await params;const query=await searchParams;const pageNumber=Math.max(1,Number.parseInt(query.page||"1",10)||1);const pageSize=60; const admin=createAdminClient();
 const {data:event}=await admin.from("events").select("id,title,description,event_date,venue,slug,status,face_indexing_authorized").eq("slug",slug).eq("status","published").maybeSingle();
 if(!event) notFound();
 const cookieStore=await cookies(); const token=cookieStore.get(guestCookieName(slug))?.value; const session=verifyGuestToken(token,slug);
 if(!session) return <main className="guest-shell"><Link className="brand guest-brand" href="/"><span className="brand-mark">M</span><span>MAHAMAYA <i>GALLERY</i></span></Link><section className="guest-gate"><LockKeyhole size={28}/><p className="eyebrow">PRIVATE EVENT GALLERY</p><h1>{event.title}</h1><p className="muted">{formatDate(event.event_date)} · {event.venue||"A celebration to remember"}</p><p className="muted small">Enter the guest passcode shared by the event host to view this gallery.</p><GuestAccessForm slug={slug}/></section><footer className="guest-footer">A private gallery by Mahamaya Gallery</footer></main>;
 const start=(pageNumber-1)*pageSize;const {data:rows,count}=await admin.from("photos").select("id,file_name,object_path,media_type,mime_type",{count:"exact"}).eq("event_id",event.id).order("sort_order",{ascending:true}).order("created_at",{ascending:true}).range(start,start+pageSize-1);
 const photos=await Promise.all((rows??[]).map(async p=>{const {data}=await admin.storage.from("event-media").createSignedUrl(p.object_path,1800);const {data:dl}=await admin.storage.from("event-media").createSignedUrl(p.object_path,1800,{download:p.file_name});return {id:p.id,name:p.file_name,kind:p.media_type,url:data?.signedUrl??"",downloadUrl:dl?.signedUrl??""};}));
 return <main className="guest-shell"><header className="guest-top"><Link className="brand guest-brand" href="/"><span className="brand-mark">M</span><span>MAHAMAYA <i>GALLERY</i></span></Link><Link className="text-link" href="/"><ArrowLeft size={14}/> Website</Link></header><section className="guest-title"><p className="eyebrow">A PRIVATE COLLECTION</p><h1>{event.title}</h1><p>{formatDate(event.event_date)} · {event.venue||"A celebration to remember"}</p>{event.description&&<p className="guest-description">{event.description}</p>}</section>{faceSearchConfigured()&&event.face_indexing_authorized&&<FaceSearch slug={slug}/>}<GuestGallery slug={slug} photos={photos} page={pageNumber} total={count??0}/><footer className="guest-footer">Every moment deserves to be remembered · Mahamaya Gallery</footer></main>;
}
