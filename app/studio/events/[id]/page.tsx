import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  ScanFace,
  Images,
  Folder,
  CalendarDays,
  Camera,
} from "lucide-react";
import { QRShare } from "@/components/qr-share";
import { PhotoUploader } from "@/components/photo-uploader";
import { EventBannerManager } from "@/components/event-banner-manager";
import { EventActions } from "@/components/event-actions";
import { FaceIndexButton } from "@/components/face-index-button";
import { OriginalCleanupButton } from "@/components/original-cleanup-button";
import { GalleryOrganizer } from "@/components/gallery-organizer";
import { updateEventDetailsAction } from "@/app/actions";
import { setEventFaceIndexingAuthorizationFormAction } from "@/app/actions/event-permissions";
import { requireOwner } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireOwner();

  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!event) notFound();

  const { data: bannerData } = event.cover_path
    ? await supabase.storage.from("event-media").createSignedUrl(event.cover_path, 3600)
    : { data: null };

  const [{ data: photos }, { data: folders }] = await Promise.all([
    supabase
      .from("photos")
      .select(
        "id,file_name,media_type,mime_type,size_bytes,object_path,created_at,face_index_status,face_index_error,folder_id,is_featured,branded_object_path,client_download_enabled",
      )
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

  const allPhotos = photos ?? [];
  const allFolders = folders ?? [];

  const photosWithPreview = await Promise.all(
    allPhotos.map(async (photo) => {
      if (photo.media_type !== "image") {
        return { ...photo, preview_url: "" };
      }

      const storagePath = photo.branded_object_path || photo.object_path;
      const { data } = await supabase.storage
        .from("event-media")
        .createSignedUrl(storagePath, 600);

      return {
        ...photo,
        preview_url: data?.signedUrl ?? "",
      };
    }),
  );
  const imageCount = allPhotos.filter((photo) => photo.media_type === "image").length;
  const videoCount = allPhotos.filter((photo) => photo.media_type === "video").length;
  const indexedCount = allPhotos.filter(
    (photo) => photo.face_index_status === "indexed",
  ).length;
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const galleryUrl = `${base}/g/${event.slug}`;
  const bannerUrl = bannerData?.signedUrl ?? "";

  return (
    <main className="studio-main event-workspace">
      <div className="event-workspace-nav">
        <Link className="event-back-link" href="/studio/events">
          <ArrowLeft size={15} /> All events
        </Link>
        <span className="event-workspace-label">EVENT WORKSPACE</span>
      </div>

      <section
        className={`event-hero ${bannerUrl ? "has-banner" : "no-banner"}`}
        style={
          bannerUrl
            ? { backgroundImage: `linear-gradient(90deg,rgba(5,5,7,.92),rgba(5,5,7,.52) 58%,rgba(5,5,7,.18)),url("${bannerUrl}")` }
            : undefined
        }
      >
        <div className="event-hero-content">
          <div className="event-hero-topline">
            <span className="event-hero-kicker">MAHAMAYA GALLERY / EVENT</span>
            <span className={`status ${event.status}`}>{event.status}</span>
          </div>

          <h1>{event.title}</h1>

          <div className="event-hero-meta">
            <span><CalendarDays size={14} /> {formatDate(event.event_date)}</span>
            <span><Camera size={14} /> {event.venue || "Venue not set"}</span>
          </div>

          {event.description && (
            <p className="event-hero-description">{event.description}</p>
          )}

          <div className="event-hero-actions">
            <Link className="button button-gold" href={`/g/${event.slug}`} target="_blank">
              Open gallery <ExternalLink size={14} />
            </Link>
            <a className="event-hero-secondary" href="#gallery-content">
              Manage photographs <ArrowLeft size={13} />
            </a>
          </div>
        </div>

        {!bannerUrl && (
          <div className="event-hero-empty-note">
            <Camera size={25} />
            <span>Add an event banner to personalise this workspace</span>
          </div>
        )}
      </section>

      <section className="event-overview-stats">
        <div className="event-overview-stat">
          <span><Images size={15} /> TOTAL MEDIA</span>
          <strong>{allPhotos.length}</strong>
          <small>{imageCount} photographs · {videoCount} videos</small>
        </div>
        <div className="event-overview-stat">
          <span><Folder size={15} /> GALLERY FOLDERS</span>
          <strong>{allFolders.length}</strong>
          <small>Organised collections</small>
        </div>
        <div className="event-overview-stat">
          <span><ScanFace size={15} /> AI INDEXED</span>
          <strong>{indexedCount}</strong>
          <small>Photographs indexed</small>
        </div>
        <div className="event-overview-stat">
          <span><CalendarDays size={15} /> EVENT STATUS</span>
          <strong className="event-status-value">{event.status}</strong>
          <small>Gallery visibility</small>
        </div>
      </section>

      <div className="event-workspace-layout">
        <div className="event-workspace-main-column">
          <section className="panel event-gallery-panel" id="gallery-content">
            <div className="event-section-heading">
              <div>
                <p className="eyebrow">01 / GALLERY CONTENT</p>
                <h2>Photographs & media</h2>
                <p>Upload, arrange and prepare the media for this event.</p>
              </div>
              <span className="event-section-count">{allPhotos.length} ITEMS</span>
            </div>

            <PhotoUploader
              eventId={event.id}
              ownerId={event.owner_id}
              folders={allFolders.map((folder) => ({
                id: folder.id,
                name: folder.name,
              }))}
            />

            <GalleryOrganizer
              eventId={event.id}
              photos={photosWithPreview.map((photo) => ({
                id: photo.id,
                file_name: photo.file_name,
                media_type: photo.media_type,
                size_bytes: photo.size_bytes,
                face_index_status: photo.face_index_status,
                folder_id: photo.folder_id,
                is_featured: Boolean(photo.is_featured),
                preview_url: photo.preview_url,
              }))}
              folders={allFolders.map((folder) => ({
                id: folder.id,
                name: folder.name,
                sort_order: folder.sort_order,
              }))}
            />
          </section>

          <section className="panel event-control-panel">
            <details className="settings-details event-edit-details">
              <summary>
                <span>
                  <span className="eyebrow">04 / EVENT INFORMATION</span>
                  <strong>Edit event details</strong>
                </span>
              </summary>
              <form action={updateEventDetailsAction} className="form-stack compact-form">
                <input type="hidden" name="event_id" value={event.id} />
                <label>
                  Event title
                  <input name="title" defaultValue={event.title} required />
                </label>
                <label>
                  Date
                  <input type="date" name="event_date" defaultValue={event.event_date || ""} />
                </label>
                <label>
                  Venue
                  <input name="venue" defaultValue={event.venue || ""} />
                </label>
                <label>
                  Description
                  <textarea name="description" defaultValue={event.description || ""} rows={3} />
                </label>
                <button className="button button-gold">Save details</button>
              </form>
            </details>
          </section>

          <section className="panel event-control-panel event-ai-panel">
            <div className="event-ai-heading">
              <span className="event-ai-icon"><ScanFace size={19} /></span>
              <div>
                <p className="eyebrow">05 / CLOUD AI</p>
                <h2>Face recognition</h2>
              </div>
            </div>

            <p className="event-control-description">
              New photographs are automatically submitted to Amazon Rekognition after
              face indexing is authorised. Each event uses its own AWS face collection.
              Guest selfies are matched only against this event.
            </p>

            <div className="event-ai-notice">
              Before enabling, confirm that affected people have received appropriate
              notice and that you have obtained the permissions and consents required
              for this use. Guests must separately consent before each selfie search.
            </div>

            <form action={setEventFaceIndexingAuthorizationFormAction} className="form-stack compact-form">
              <input type="hidden" name="event_id" value={event.id} />
              <label className="consent-line">
                <input
                  type="checkbox"
                  name="authorized"
                  value="true"
                  defaultChecked={Boolean(event.face_indexing_authorized)}
                />
                I confirm that the required notice and permissions/consents for this
                event’s face indexing have been obtained.
              </label>
              <button className="button button-quiet">Save permission setting</button>
            </form>

            <div className="event-ai-state">
              <span>Event authorisation</span>
              <strong className={event.face_indexing_authorized ? "enabled" : "disabled"}>
                {event.face_indexing_authorized ? "Enabled" : "Not enabled"}
              </strong>
            </div>

            <p className="hint">
              Uncheck the confirmation and save to disable indexing. This deletes the
              event’s AWS face collection and local face-search records.
              Existing pending photos can be submitted once enabled.
            </p>

            {event.face_indexing_authorized && <FaceIndexButton eventId={event.id} />}
            <OriginalCleanupButton eventId={event.id} />

            <div className="event-ai-links">
              <Link className="text-link" href="/studio/settings">
                Cloud service configuration <ExternalLink size={13} />
              </Link>
              <Link className="text-link" href="/studio/face-search-history">
                Face-recognition consent history <ExternalLink size={13} />
              </Link>
            </div>
          </section>
        </div>

        <aside className="event-workspace-sidebar">
          <section className="panel event-control-panel">
            <div className="event-section-heading compact">
              <div>
                <p className="eyebrow">02 / EVENT APPEARANCE</p>
                <h2>Event banner</h2>
              </div>
            </div>
            <EventBannerManager
              eventId={event.id}
              ownerId={event.owner_id}
              currentUrl={bannerUrl}
            />
          </section>

          <section className="panel event-control-panel">
            <p className="eyebrow">03 / CLIENT ACCESS</p>
            <h2>Gallery sharing</h2>
            <p className="event-control-description">
              Share this private gallery link with your invited clients.
            </p>
            <div className="event-share-link">
              <span>{galleryUrl}</span>
              <Link href={`/g/${event.slug}`} target="_blank" aria-label="Open gallery">
                <ExternalLink size={15} />
              </Link>
            </div>
            <QRShare value={galleryUrl} eventTitle={event.title} />
            <div className="event-share-status">
              <span>Publication status</span>
              <span className={`status ${event.status}`}>{event.status}</span>
            </div>
            <EventActions eventId={event.id} status={event.status} />
          </section>


        </aside>
      </div>
    </main>
  );
}
