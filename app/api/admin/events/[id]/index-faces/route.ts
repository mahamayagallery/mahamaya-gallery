import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { enqueuePhotosForFaceIndex, faceQueueConfigured, faceSearchConfigured } from "@/lib/face-recognition";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!faceSearchConfigured()) return NextResponse.json({ error: "Configure AWS Rekognition credentials before indexing event photos." }, { status: 503 });
    const { id } = await params;
    const body = await request.json().catch(() => ({})) as { retryFailed?: boolean };
    const { supabase } = await requireOwner();
    const { data: event } = await supabase.from("events").select("id,face_indexing_authorized").eq("id", id).maybeSingle();
    if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    if (!event.face_indexing_authorized) return NextResponse.json({ error: "Enable face indexing for this event after confirming you have the required permissions." }, { status: 403 });
    const admin = createAdminClient();
    if (body.retryFailed) {
      const { error } = await admin.from("photos").update({ face_index_status: "pending", face_index_error: null }).eq("event_id", id).eq("face_index_status", "failed").not("branded_object_path", "is", "null");
      if (error) throw error;
    }
    // Photos without branded copies cannot be indexed.
    const { error: unbrandedError } = await admin.from("photos")
      .update({
        face_index_status: "failed",
        face_index_error: "Branding must complete before face indexing."
      })
      .eq("event_id", id)
      .eq("media_type", "image")
      .eq("face_index_status", "pending")
      .is("branded_object_path", null);

    if (unbrandedError) throw unbrandedError;

    const batchSize = faceQueueConfigured() ? 50 : 3;
    const { data: photos, error } = await admin.from("photos")
      .select("id,branded_object_path")
      .eq("event_id", id)
      .eq("media_type", "image")
      .eq("face_index_status", "pending")
      .not("branded_object_path", "is", "null")
      .order("created_at", { ascending: true })
      .limit(batchSize);
    if (error) throw error;
    const result = await enqueuePhotosForFaceIndex((photos ?? []).filter((photo) => photo.branded_object_path).map((photo) => ({ eventId: id, photoId: photo.id, objectPath: photo.branded_object_path! })));
    const { submitted, failed } = result;
    const { count, error: countError } = await admin.from("photos").select("id", { count: "exact", head: true }).eq("event_id", id).eq("media_type", "image").eq("face_index_status", "pending")
      .not("branded_object_path", "is", "null");
    if (countError) throw countError;
    return NextResponse.json({ submitted, failed, remaining: count ?? 0, done: (count ?? 0) === 0, mode: faceQueueConfigured() ? "queued" : "inline" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not submit event photos for cloud face indexing." }, { status: 500 });
  }
}
