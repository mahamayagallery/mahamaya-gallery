import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import { guestCookieName, verifyGuestToken } from "@/lib/guest-token";

export async function getGuestEvent(slug: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(guestCookieName(slug))?.value;
  const session = verifyGuestToken(token, slug);
  if (!session) return null;
  const admin = createAdminClient();
  const { data: event, error } = await admin.from("events").select("id,title,description,event_date,venue,slug,status,cover_path").eq("slug", slug).eq("status", "published").maybeSingle();
  if (error || !event) return null;
  const { data: rows } = await admin.from("photos").select("id,file_name,object_path,branded_object_path,media_type,mime_type,size_bytes,created_at").eq("event_id", event.id).order("sort_order", { ascending: true }).order("created_at", { ascending: true });
  const photos = await Promise.all((rows ?? []).map(async (photo) => {
    const path = photo.media_type === "image" ? photo.branded_object_path : photo.object_path;
    const { data } = path
      ? await admin.storage.from("event-media").createSignedUrl(path, 60 * 30)
      : { data: null };
    const { data: download } = path
      ? await admin.storage.from("event-media").createSignedUrl(path, 60 * 30, { download: photo.file_name })
      : { data: null };
    return { ...photo, url: data?.signedUrl ?? null, downloadUrl: download?.signedUrl ?? null };
  }));
  return { event, photos, visitorId: session.sid };
}
