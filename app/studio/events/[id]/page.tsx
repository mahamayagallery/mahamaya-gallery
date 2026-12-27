import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, ScanFace } from "lucide-react";
import { QRShare } from "@/components/qr-share";
import { PhotoUploader } from "@/components/photo-uploader";
import { EventActions } from "@/components/event-actions";
import { FaceIndexButton } from "@/components/face-index-button";
import { GalleryOrganizer } from "@/components/gallery-organizer";
import {
  resetEventPasscodeAction,
  setEventFaceIndexingAuthorizationAction,
  updateEventDetailsAction,
} from "@/app/actions";
import { setEventFaceIndexingAuthorizationFormAction } from "@/app/actions/event-permissions";
import { requireOwner } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireOwner();

  const { data: event } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (!event) notFound();

  const [{ data: photos }, { data: folders }] = await Promise.all([
    supabase
      .from("photos")
      .select("id,file_name,media_type,mime_type,size_bytes,object_path,created_at,face_index_status,face_index_error,folder_id,is_featured")
      .eq("event_id", id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("gallery_folders")
      .select("id,name,sort_order")
      .eq("event_id", id)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">EVENT WORKSPACE</p>
          <h1>{event.title}</h1>
          <p className="muted small">{formatDate(event.event_date)} · {event.venue || "Venue not set"}</p>
        </div>
        <Link className="text-link" href="/studio/events"><ArrowLeft size={14} /> All events</Link>
      </header>

      <div className="event-detail-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">GALLERY CONTENT</p>
              <h2>Photographs & media <span className="count-pill">{photos?.length ?? 0}</span></h2>
            </div>
          </div>
          <PhotoUploader eventId={event.id} ownerId={event.owner_id} />
          <GalleryOrganizer
            eventId={event.id}
            photos={(photos ?? []).map((photo) => ({
              id: photo.id,
              file_name: photo.file_name,
              media_type: photo.media_type,
              size_bytes: photo.size_bytes,
              face_index_status: photo.face_index_status,
              folder_id: photo.folder_id,
              is_featured: Boolean(photo.is_featured),
            }))}
            folders={(folders ?? []).map((folder) => ({
              id: folder.id,
              name: folder.name,
              sort_order: folder.sort_order,
            }))}
          />
        </section>

        <aside className="panel event-side-panel">
          <p className="eyebrow">EVENT SETTINGS</p>
          <span className={`status ${event.status}`}>{event.status}</span>
          <p className="muted small">Guest link</p>
          <Link className="share-url" href={`/g/${event.slug}`} target="_blank">
            {base}/g/{event.slug} <ExternalLink size={13} />
          </Link>
          <QRShare value={`${base}/g/${event.slug}`} />
          <p className="hint">Guests also need the passcode you created. The passcode is not displayed here or stored in readable form.</p>

          <details className="settings-details">
            <summary>Edit event details</summary>
            <form action={updateEventDetailsAction} className="form-stack compact-form">
              <input type="hidden" name="event_id" value={event.id} />
              <label>Event title<input name="title" defaultValue={event.title} required /></label>
              <label>Date<input type="date" name="event_date" defaultValue={event.event_date || ""} /></label>
              <label>Venue<input name="venue" defaultValue={event.venue || ""} /></label>
              <label>Description<textarea name="description" defaultValue={event.description || ""} rows={3} /></label>
              <button className="button button-quiet">Save details</button>
            </form>
          </details>

          <details className="settings-details">
            <summary>Reset guest passcode</summary>
            <form action={resetEventPasscodeAction} className="form-stack compact-form">
              <input type="hidden" name="event_id" value={event.id} />
              <label>New passcode<input name="guest_passcode" minLength={4} maxLength={32} required /></label>
              <button className="button button-quiet">Update passcode</button>
            </form>
          </details>

          <EventActions eventId={event.id} status={event.status} />
          <hr />

          <div className="ai-panel">
            <h3><ScanFace size={18} /> Cloud AI face recognition</h3>
            <p>New photographs are automatically submitted to Amazon Rekognition after you enable face indexing for this event. The event uses its own AWS face collection; guest selfies are matched only against this event.</p>
            <p className="hint">Before enabling, confirm that affected people have received appropriate notice and that you have obtained the permissions/consents required for this use. Guests must separately consent before each selfie search.</p>
            <form action={setEventFaceIndexingAuthorizationFormAction} className="form-stack compact-form">
              <input type="hidden" name="event_id" value={event.id} />
              <label className="consent-line">
                <input type="checkbox" name="authorized" value="true" defaultChecked={Boolean(event.face_indexing_authorized)} />
                I confirm that the required notice and permissions/consents for this event’s face indexing have been obtained.
              </label>
              <button className="button button-quiet">Save permission setting</button>
            </form>
            <p className="hint">
              Event authorization: {event.face_indexing_authorized ? "enabled" : "not enabled"}.
              Uncheck the confirmation and save to disable indexing; this deletes the event&apos;s AWS face collection and local face-search records.
              Existing pending photos can be submitted below once enabled.
            </p>
            {event.face_indexing_authorized && <FaceIndexButton eventId={event.id} />}
            <Link className="text-link" href="/studio/settings">Cloud service configuration <ExternalLink size={13} /></Link>
            <p style={{ marginTop: 12 }}>
              <Link className="text-link" href="/studio/face-search-history">View face-recognition consent history <ExternalLink size={13} /></Link>
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
