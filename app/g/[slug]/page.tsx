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
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const pageNumber = Math.max(1, Number.parseInt(query.page || "1", 10) || 1);
  const pageSize = 60;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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

  const galleryPath = pageNumber > 1 ? `/g/${slug}?page=${pageNumber}` : `/g/${slug}`;

  // Public landing page: event details only, never photographs.
  if (!user) {
    return (
      <main className="guest-shell">
        <header className="guest-top">
          <Link className="brand guest-brand" href="/">
            <Image
              src="/media/mahamaya-studio-logo.webp"
              alt="Mahamaya Studio"
              width={32}
              height={32}
              priority
              className="guest-logo"
            />
            <span className="guest-brand-name">MAHAMAYA<i>GALLERY</i></span>
          </Link>
          <Link className="text-link" href={`/client/login?next=${encodeURIComponent(galleryPath)}`}>
            Client sign in
          </Link>
        </header>

        {bannerData?.signedUrl && (
          <div className="guest-event-banner">
            <Image
              src={bannerData.signedUrl}
              alt={`${event.title} event banner`}
              fill
              priority
              unoptimized
              sizes="100vw"
            />
          </div>
        )}

        <section className="guest-title">
          <p className="eyebrow">YOUR PRIVATE COLLECTION</p>
          <h1>{event.title}</h1>
          <p>{formatDate(event.event_date)} · {event.venue || "A celebration to remember"}</p>
          {event.description && <p className="guest-description">{event.description}</p>}
          <p className="muted small">
            Sign in or create an account using the email address assigned to this event by the studio.
          </p>
          <div className="form-stack" style={{ maxWidth: "360px", margin: "24px auto" }}>
            <Link className="button button-gold" href={`/client/login?next=${encodeURIComponent(galleryPath)}`}>
              Sign in
            </Link>
            <Link className="button" href={`/client/register?next=${encodeURIComponent(galleryPath)}`}>
              Create client account
            </Link>
          </div>
        </section>

        <footer className="guest-footer">
          Every moment deserves to be remembered · Mahamaya Gallery
        </footer>
      </main>
    );
  }

  if (!user.email_confirmed_at) {
    redirect(`/client/login?error=verify-email&next=${encodeURIComponent(galleryPath)}`);
  }

  const { data: clients, error: clientError } = await admin
    .from("clients")
    .select("id")
    .eq("client_user_id", user.id)
    .eq("owner_id", event.owner_id);

  if (clientError) {
    throw new Error("Unable to verify client account.");
  }

  let clientIds = (clients ?? []).map((client) => client.id);

  // Automatically link a verified account to its assigned event.
  if (!clientIds.length) {
    const { error: acceptanceError } = await supabase.rpc(
      "accept_event_invitation_by_email",
      { p_event_id: event.id }
    );

    if (!acceptanceError) {
      const { data: refreshedClients, error: refreshedClientError } = await admin
        .from("clients")
        .select("id")
        .eq("client_user_id", user.id)
        .eq("owner_id", event.owner_id);

      if (refreshedClientError) {
        throw new Error("Unable to verify client account.");
      }

      clientIds = (refreshedClients ?? []).map((client) => client.id);
    }
  }

  if (!clientIds.length) notFound();

  const { data: access, error: accessError } = await admin
    .from("client_event_access")
    .select("event_id")
    .in("client_id", clientIds)
    .eq("event_id", event.id)
    .eq("owner_id", event.owner_id)
    .is("revoked_at", null)
    .maybeSingle();

  if (accessError || !access) notFound();

  const start = (pageNumber - 1) * pageSize;

  const { data: rows, count, error: photosError } = await admin
    .from("photos")
    .select("id,file_name,branded_object_path,media_type", { count: "exact" })
    .eq("event_id", event.id)
    .eq("owner_id", event.owner_id)
    .eq("media_type", "image")
    .eq("client_download_enabled", true)
    .not("branded_object_path", "is", null)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .range(start, start + pageSize - 1);

  if (photosError) {
    throw new Error("Unable to load event photographs.");
  }

  const photos = await Promise.all(
    (rows ?? []).map(async (photo) => {
      const path = photo.branded_object_path;
      if (!path) return null;

      const prefix = `${event.owner_id}/${event.id}/branded/`;
      const filename = path.slice(prefix.length);

      if (
        !path.startsWith(prefix) ||
        !filename ||
        filename.includes("/") ||
        filename.includes("..") ||
        !/^[a-zA-Z0-9_-]+\\.webp$/i.test(filename)
      ) {
        return null;
      }

      const { data } = await admin.storage
        .from("event-media")
        .createSignedUrl(path, 120);

      const { data: download } = await admin.storage
        .from("event-media")
        .createSignedUrl(path, 120, {
          download: `mahamaya-${photo.id}.webp`,
        });

      if (!data?.signedUrl) return null;

      return {
        id: photo.id,
        name: photo.file_name,
        kind: photo.media_type,
        url: data.signedUrl,
        downloadUrl: download?.signedUrl ?? data.signedUrl,
      };
    })
  );

  return (
    <main className="guest-shell">
      <header className="guest-top">
        <Link className="brand guest-brand" href="/">
          <Image
            src="/media/mahamaya-studio-logo.webp"
            alt="Mahamaya Studio"
            width={32}
            height={32}
            priority
            className="guest-logo"
          />
          <span className="guest-brand-name">
            MAHAMAYA
            <i>GALLERY</i>
          </span>
        </Link>
        <Link className="text-link" href="/my-library">
          <ArrowLeft size={14} /> My Library
        </Link>
      </header>

      {bannerData?.signedUrl && (
        <div className="guest-event-banner">
          <Image
            src={bannerData.signedUrl}
            alt={`${event.title} event banner`}
            fill
            priority
            unoptimized
            sizes="100vw"
          />
        </div>
      )}

      <section className="guest-title">
        <p className="eyebrow">YOUR PRIVATE COLLECTION</p>
        <h1>{event.title}</h1>
        <p>
          {formatDate(event.event_date)} ·{" "}
          {event.venue || "A celebration to remember"}
        </p>
        {event.description && (
          <p className="guest-description">{event.description}</p>
        )}
      </section>

      {faceSearchConfigured() && event.face_indexing_authorized && (
        <FaceSearch slug={slug} />
      )}

      <GuestGallery
        slug={slug}
        photos={photos.filter((photo): photo is NonNullable<typeof photo> => photo !== null)}
        page={pageNumber}
        total={count ?? 0}
      />

      <footer className="guest-footer">
        Every moment deserves to be remembered · Mahamaya Gallery
      </footer>
    </main>
  );
}
