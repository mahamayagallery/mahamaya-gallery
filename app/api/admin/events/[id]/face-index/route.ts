import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { deleteEventFaceCollection, faceSearchConfigured } from "@/lib/face-recognition";

export const runtime = "nodejs";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { supabase } = await requireOwner();
    const { data: event } = await supabase.from("events").select("id").eq("id", id).maybeSingle();
    if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    if (!faceSearchConfigured()) return NextResponse.json({ error: "Configure AWS Rekognition before deleting cloud face data." }, { status: 503 });
    const admin = createAdminClient();
    const { count: queuedCount, error: queuedError } = await admin.from("photos").select("id", { count: "exact", head: true }).eq("event_id", id).eq("face_index_status", "queued");
    if (queuedError) throw queuedError;
    if (queuedCount) return NextResponse.json({ error: "Wait for queued AWS indexing jobs to finish before clearing this event's face collection." }, { status: 409 });
    await deleteEventFaceCollection(id);
    const { error } = await admin.from("photo_faces").delete().eq("event_id", id);
    if (error) throw error;
    const { error: consentError } = await admin.from("face_search_consents").delete().eq("event_id", id);
    if (consentError) throw consentError;
    const { error: limitError } = await admin.from("face_search_rate_limits").delete().eq("event_id", id);
    if (limitError) throw limitError;
    const { error: resetError } = await admin.from("photos").update({ face_index_status: "pending", face_indexed_at: null, face_index_error: null }).eq("event_id", id).eq("media_type", "image");
    if (resetError) throw resetError;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete the event face index." }, { status: 500 });
  }
}
