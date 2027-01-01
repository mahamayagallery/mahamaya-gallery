import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { guestCookieName, verifyGuestToken } from "@/lib/guest-token";
import { GuestAccessForm } from "@/components/guest-access-form";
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
  const pageNumber = Math.max(
    1,
    Number.parseInt(query.page || "1", 10) || 1
  );
  const pageSize = 60;

  const admin = createAdminClient();

  const { data: event } = await admin
    .from("events")
    .select("id,title,description,event_date,venue,slug,status,face_indexing_authorized")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!event) notFound();

  const cookieStore = await cookies();
  const guestSession = verifyGuestToken(
    cookieStore.get(guestCookieName(slug))?.value,
    slug
  );

  const start = (pageNumber - 1) * pageSize;

  const { data: rows, count } = await admin
    .from("photos")
    .select("id,file_name,object_path,branded_object_path,media_type,mime_type", {
      count: "exact",
    })
    .eq("event_id", event.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .range(start, start + pageSize - 1);

  const photos = await Promise.all(
    (rows ?? []).map(async (photo) => {
      // Guest images use the branded copy whenever it exists.
      // Non-image media continues using its original uploaded file.
      const guestPath =
        photo.media_type === "image"
          ? photo.branded_object_path
          : photo.object_path;

      const { data } = guestPath
        ? await admin.storage.from("event-media").createSignedUrl(guestPath, 1800)
        : { data: null };

      const { data: download } = await admin.storage
        .from("event-media")
        .createSignedUrl(guestPath, 1800, {
          download: photo.file_name,
        });

      return {
        id: photo.id,
        name: photo.file_name,
        kind: photo.media_type,
        url: data?.signedUrl ?? "",
        downloadUrl: download?.signedUrl ?? "",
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
        <Link className="text-link" href="/">
          <ArrowLeft size={14} /> Website
        </Link>
      </header>

      <section className="guest-title">
        <p className="eyebrow">A PRIVATE COLLECTION</p>
        <h1>{event.title}</h1>
        <p>
          {formatDate(event.event_date)} ·{" "}
          {event.venue || "A celebration to remember"}
        </p>
        {event.description && (
          <p className="guest-description">{event.description}</p>
        )}
      </section>

      {!guestSession && <GuestAccessForm slug={slug} />}

      {faceSearchConfigured() && event.face_indexing_authorized && guestSession && (
        <FaceSearch slug={slug} />
      )}

      <GuestGallery
        slug={slug}
        photos={photos}
        page={pageNumber}
        total={count ?? 0}
      />

      <footer className="guest-footer">
        Every moment deserves to be remembered · Mahamaya Gallery
      </footer>
    </main>
  );
}
