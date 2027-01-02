import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { GuestGallery } from "@/components/guest-gallery";
import { FaceSearch } from "@/components/face-search";
import { faceSearchConfigured } from "@/lib/face-recognition";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function GuestPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; folder?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const pageSize = 60;
  const requestedPage = Math.max(1, Number.parseInt(query.page || "1", 10) || 1);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = createAdminClient();

  const { data: event } = await admin
    .from("events")
    .select("id,owner_id,title,description,event_date,venue,slug,status,face_indexing_authorized,cover_path")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!event) notFound();

  const { data: bannerData } = event.cover_path
    ? await admin.storage.from("event-media").createSignedUrl(event.cover_path, 3600)
    : { data: null };

  const galleryPath = `/g/${slug}`;

  if (!user) {
    return (
      <main className="guest-shell">
        <header className="guest-top">
          <Link className="brand guest-brand" href="/">
            <Image src="/media/mahamaya-studio-logo.webp" alt="Mahamaya Studio" width={32} height={32} priority className="guest-logo"/>
            <span className="guest-brand-name">MAHAMAYA<i>GALLERY</i></span>
          </Link>
          <Link className="text-link" href={`/client/login?next=${encodeURIComponent(galleryPath)}`}>Sign in</Link>
        </header>

        {bannerData?.signedUrl && (
          <div className="guest-event-banner">
            <Image src={bannerData.signedUrl} alt={`${event.title} event banner`} fill priority unoptimized sizes="100vw"/>
            <div className="guest-banner-gradient"/>
            <div className="guest-banner-copy">
              <h1>{event.title}</h1>
              <p>{formatDate(event.event_date)} · {event.venue || "A celebration to remember"}</p>
            </div>
          </div>
        )}

        <section className="guest-title guest-public-title">
          {!bannerData?.signedUrl && <><h1>{event.title}</h1><p>{formatDate(event.event_date)} · {event.venue || "A celebration to remember"}</p></>}
          {event.description && <p className="guest-description">{event.description}</p>}
          <p className="muted small">This private gallery link is your invitation. Sign in or create an account to access the photographs.</p>
          <div className="guest-auth-actions">
            <Link className="button button-gold" href={`/client/login?next=${encodeURIComponent(galleryPath)}`}>Sign in</Link>
            <Link className="button" href={`/client/register?next=${encodeURIComponent(galleryPath)}`}>Create account</Link>
          </div>
        </section>
        <footer className="guest-footer">Every moment deserves to be remembered · Mahamaya Gallery</footer>
      </main>
    );
  }

  if (!user.email_confirmed_at) {
    redirect(`/client/login?error=verify-email&next=${encodeURIComponent(galleryPath)}`);
  }

  const { error: accessGrantError } = await admin
    .from("gallery_link_access")
    .upsert(
      { user_id: user.id, event_id: event.id, owner_id: event.owner_id },
      { onConflict: "user_id,event_id", ignoreDuplicates: true }
    );

  if (accessGrantError) throw new Error("Unable to record gallery access.");

  const { data: folderRows, error: foldersError } = await admin
    .from("gallery_folders")
    .select("id,name,sort_order")
    .eq("event_id", event.id)
    .eq("owner_id", event.owner_id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (foldersError) { console.error("[Gallery folders error]", JSON.stringify({ message: foldersError.message, code: foldersError.code, details: foldersError.details, hint: foldersError.hint }, null, 2)); throw new Error(`Unable to load gallery folders: ${foldersError.message || foldersError.code || "Unknown database error"}`); }

  const folders = await Promise.all((folderRows ?? []).map(async (folder) => {
    const { count, error } = await admin
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("event_id", event.id)
      .eq("owner_id", event.owner_id)
      .eq("folder_id", folder.id)
      .eq("media_type", "image")
      .eq("client_download_enabled", true)
      .not("branded_object_path", "is", null);
    if (error) throw new Error("Unable to count folder photographs.");
    return { id: folder.id, name: folder.name, total: count ?? 0 };
  }));

  const activeFolder = folders.find((folder) => folder.id === query.folder) ?? folders[0];
  if (!activeFolder) {
    return (
      <main className="guest-shell">
        <header className="guest-top">
          <Link className="brand guest-brand" href="/"><Image src="/media/mahamaya-studio-logo.webp" alt="Mahamaya Studio" width={32} height={32}/><span className="guest-brand-name">MAHAMAYA<i>GALLERY</i></span></Link>
          <Link className="text-link" href="/my-library"><ArrowLeft size={14}/> My Library</Link>
        </header>
        <section className="guest-empty"><h2>No folders are available yet.</h2></section>
      </main>
    );
  }

  const total = activeFolder.total;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const pageNumber = Math.min(requestedPage, pages);
  const start = (pageNumber - 1) * pageSize;

  const { data: rows, error: photosError } = await admin
    .from("photos")
    .select("id,file_name,branded_object_path,media_type")
    .eq("event_id", event.id)
    .eq("owner_id", event.owner_id)
    .eq("folder_id", activeFolder.id)
    .eq("media_type", "image")
    .eq("client_download_enabled", true)
    .not("branded_object_path", "is", null)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .range(start, start + pageSize - 1);

  if (photosError) throw new Error("Unable to load event photographs.");

  const photos = await Promise.all((rows ?? []).map(async (photo) => {
    const path = photo.branded_object_path;
    if (!path) return null;
    const prefix = `${event.owner_id}/${event.id}/branded/`;
    const filename = path.slice(prefix.length);
    if (!path.startsWith(prefix) || !filename || filename.includes("/") || filename.includes("..") || !/^[a-zA-Z0-9_-]+\.webp$/i.test(filename)) return null;

    const { data } = await admin.storage.from("event-media").createSignedUrl(path, 600);
    const { data: download } = await admin.storage.from("event-media").createSignedUrl(path, 600, { download: `mahamaya-${photo.id}.webp` });
    if (!data?.signedUrl) return null;

    return { id: photo.id, name: photo.file_name, kind: photo.media_type, url: data.signedUrl, downloadUrl: download?.signedUrl ?? data.signedUrl };
  }));

  return (
    <main className="guest-shell">
      <header className="guest-top">
        <Link className="brand guest-brand" href="/">
          <Image src="/media/mahamaya-studio-logo.webp" alt="Mahamaya Studio" width={32} height={32} priority className="guest-logo"/>
          <span className="guest-brand-name">MAHAMAYA<i>GALLERY</i></span>
        </Link>
        <Link className="text-link" href="/my-library"><ArrowLeft size={14}/> My Library</Link>
      </header>

      {bannerData?.signedUrl && (
        <div className="guest-event-banner">
          <Image src={bannerData.signedUrl} alt={`${event.title} event banner`} fill priority unoptimized sizes="100vw"/>
          <div className="guest-banner-gradient"/>
          <div className="guest-banner-copy">
            <h1>{event.title}</h1>
            <p>{formatDate(event.event_date)} · {event.venue || "A celebration to remember"}</p>
          </div>
        </div>
      )}
      {!bannerData?.signedUrl && (
        <section className="guest-title"><h1>{event.title}</h1><p>{formatDate(event.event_date)} · {event.venue || "A celebration to remember"}</p>{event.description && <p className="guest-description">{event.description}</p>}</section>
      )}

      {faceSearchConfigured() && event.face_indexing_authorized && <FaceSearch slug={slug}/>}

      <GuestGallery slug={slug} photos={photos.filter((photo): photo is NonNullable<typeof photo> => photo !== null)} folders={folders} selectedFolder={activeFolder.id} page={pageNumber} total={total} pageSize={pageSize}/>

      <footer className="guest-footer">Every moment deserves to be remembered · Mahamaya Gallery</footer>
    </main>
  );
}
