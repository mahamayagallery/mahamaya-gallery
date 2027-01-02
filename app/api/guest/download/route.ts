import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !user.email_confirmed_at) {
      return NextResponse.json({ error: "Please sign in to download this gallery." }, { status: 401 });
    }

    const body = await request.json() as { slug?: string; eventId?: string; folderId?: string; photoIds?: string[] | null };
    if ((!body.slug && !body.eventId) || !body.folderId) {
      return NextResponse.json({ error: "A gallery folder is required." }, { status: 400 });
    }
    if (body.photoIds && (!Array.isArray(body.photoIds) || body.photoIds.length > 60 || body.photoIds.some((id) => typeof id !== "string"))) {
      return NextResponse.json({ error: "Select up to 60 photographs at a time." }, { status: 400 });
    }

    const admin = createAdminClient();
    let eventQuery = admin.from("events")
      .select("id,owner_id,slug,status")
      .eq("status", "published");

    if (body.eventId) {
      eventQuery = eventQuery.eq("id", body.eventId);
    } else {
      eventQuery = eventQuery.eq("slug", body.slug!);
    }

    const { data: event } = await eventQuery.maybeSingle();
    if (!event) return NextResponse.json({ error: "Gallery not found." }, { status: 404 });

    const { data: access } = await admin.from("gallery_link_access")
      .select("event_id")
      .eq("user_id", user.id)
      .eq("event_id", event.id)
      .maybeSingle();

    if (body.eventId && !access) {
      return NextResponse.json({ error: "You do not have access to this gallery." }, { status: 403 });
    }

    const { data: folder } = await admin.from("gallery_folders")
      .select("id,name").eq("id", body.folderId)
      .eq("event_id", event.id).eq("owner_id", event.owner_id).maybeSingle();
    if (!folder) return NextResponse.json({ error: "Folder not found." }, { status: 404 });

    if (!body.eventId) {
      const { error: accessError } = await admin.from("gallery_link_access").upsert(
        { user_id: user.id, event_id: event.id, owner_id: event.owner_id },
        { onConflict: "user_id,event_id", ignoreDuplicates: true }
      );
      if (accessError) return NextResponse.json({ error: "Gallery access could not be verified." }, { status: 403 });
    }

    let query = admin.from("photos")
      .select("id,file_name,branded_object_path")
      .eq("event_id", event.id).eq("owner_id", event.owner_id)
      .eq("folder_id", folder.id).eq("media_type", "image")
      .eq("client_download_enabled", true).not("branded_object_path", "is", null)
      .order("sort_order", { ascending: true }).order("created_at", { ascending: true });

    if (body.photoIds?.length) query = query.in("id", body.photoIds);
    const { data: photos, error } = await query.limit(body.photoIds ? 60 : 500);
    if (error) throw error;
    if (!photos?.length) return NextResponse.json({ error: "No downloadable photographs found." }, { status: 404 });

    const zip = new JSZip();
    for (const photo of photos) {
      const path = photo.branded_object_path;
      const prefix = `${event.owner_id}/${event.id}/branded/`;
      const filename = path?.slice(prefix.length);
      if (!path?.startsWith(prefix) || !filename || filename.includes("/") || filename.includes("..") || !/^[a-zA-Z0-9_-]+\.webp$/i.test(filename)) continue;

      const { data, error: downloadError } = await admin.storage.from("event-media").download(path);
      if (downloadError || !data) continue;
      zip.file(`${String(photo.file_name || photo.id).replace(/[\\/:*?"<>|]/g, "_")}.webp`, await data.arrayBuffer());
    }

    const archive = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 4 } });
    const safeName = folder.name.replace(/[^a-z0-9-_]+/gi, "-") || "gallery";
    return new NextResponse(Buffer.from(archive), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${safeName}.zip"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Guest gallery download failed", error);
    return NextResponse.json({ error: "The download could not be prepared. Please try again." }, { status: 500 });
  }
}
