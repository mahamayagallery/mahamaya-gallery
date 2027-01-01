import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { faceSearchConfigured, searchEventFaces } from "@/lib/face-recognition";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    if (!faceSearchConfigured()) return NextResponse.json({ error: "Cloud face recognition is being configured. Please contact the event host." }, { status: 503 });
    const form = await request.formData();
    const slug = String(form.get("slug") || "");
    const consent = String(form.get("consent") || "");
    const file = form.get("selfie");
    if (!/^[a-z0-9-]{2,80}$/.test(slug) || consent !== "yes" || !(file instanceof File)) {
      return NextResponse.json({ error: "A valid event, selfie and affirmative consent are required." }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Selfie must be 5 MB or smaller." }, { status: 413 });
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return NextResponse.json({ error: "Use a JPEG, PNG or WebP selfie." }, { status: 415 });
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Please sign in to access this event." }, { status: 401 });
    }

    if (!user.email_confirmed_at) {
      return NextResponse.json({ error: "Please verify your email address." }, { status: 403 });
    }

    const admin = createAdminClient();
    const { data: event } = await admin
      .from("events")
      .select("id,owner_id,face_indexing_authorized")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });

    const { data: clients, error: clientError } = await admin
      .from("clients")
      .select("id")
      .eq("client_user_id", user.id)
      .eq("owner_id", event.owner_id);

    if (clientError) throw clientError;

    const clientIds = (clients ?? []).map((client) => client.id);
    if (!clientIds.length) {
      return NextResponse.json({ error: "You do not have access to this event." }, { status: 403 });
    }

    const { data: access, error: accessError } = await admin
      .from("client_event_access")
      .select("event_id")
      .in("client_id", clientIds)
      .eq("event_id", event.id)
      .eq("owner_id", event.owner_id)
      .is("revoked_at", null)
      .maybeSingle();

    if (accessError) throw accessError;
    if (!access) {
      return NextResponse.json({ error: "You do not have access to this event." }, { status: 403 });
    }
    if (!event.face_indexing_authorized) return NextResponse.json({ error: "Face search has not been enabled for this event." }, { status: 403 });
    const { data: withinLimit, error: rateLimitError } = await admin.rpc("consume_face_search_rate_limit", {
      p_event_id: event.id,
      p_visitor_key: user.id,
      p_limit: 5,
      p_window_seconds: 600,
    });
    if (rateLimitError) throw rateLimitError;
    if (withinLimit !== true) {
      return NextResponse.json({ error: "You have reached the face-search limit for this event. Please try again in 10 minutes." }, {
        status: 429,
        headers: { "Cache-Control": "no-store", "Retry-After": "600" },
      });
    }

    const { error: consentError } = await admin.from("face_search_consents").insert({
      event_id: event.id,
      visitor_key: user.id,
      consent_version: "2026-12-26",
      purpose: "single_event_search_with_aws_rekognition",
    });
    if (consentError) throw consentError;

    const faceMatches = await searchEventFaces(event.id, Buffer.from(await file.arrayBuffer()));
    const scores = new Map<string, number>();
    for (const match of faceMatches) {
      const photoId = match.Face?.ExternalImageId;
      if (!photoId) continue;
      scores.set(photoId, Math.max(scores.get(photoId) ?? 0, match.Similarity ?? 0));
    }
    const ids = [...scores.keys()];
    if (!ids.length) return NextResponse.json({ matches: [] }, { headers: { "Cache-Control": "no-store" } });
    const { data: photos, error: photoError } = await admin.from("photos")
      .select("id,branded_object_path,file_name")
      .eq("event_id", event.id)
      .eq("media_type", "image")
      .in("id", ids);
    if (photoError) throw photoError;
    const output = await Promise.all((photos ?? []).map(async (photo) => {
      const { data } = photo.branded_object_path
        ? await admin.storage.from("event-media").createSignedUrl(photo.branded_object_path, 900)
        : { data: null };
      return { id: photo.id, url: data?.signedUrl ?? "", similarity: scores.get(photo.id) ?? 0 };
    }));
    return NextResponse.json({ matches: output.filter((match) => match.url).sort((a, b) => b.similarity - a.similarity) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Cloud face search is unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
