import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ eventId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isSafeBrandedPath(
  path: string,
  ownerId: string,
  eventId: string
) {
  const prefix = `${ownerId}/${eventId}/branded/`;

  if (!path.startsWith(prefix)) return false;

  const filename = path.slice(prefix.length);

  return (
    filename.length > 0 &&
    !filename.includes("/") &&
    !filename.includes("..") &&
    /^[a-zA-Z0-9_-]+\.webp$/i.test(filename)
  );
}

export async function GET(_request: Request, { params }: Context) {
  try {
    const { eventId } = await params;

    if (!UUID_PATTERN.test(eventId)) {
      return NextResponse.json(
        { error: "Invalid event." },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    if (!user.email_confirmed_at) {
      return NextResponse.json(
        { error: "Verify your email address first." },
        { status: 403 }
      );
    }

    const admin = createAdminClient();

    const { data: clients, error: clientError } = await admin
      .from("clients")
      .select("id,owner_id")
      .eq("client_user_id", user.id);

    if (clientError) {
      throw new Error("Unable to verify client account.");
    }

    const clientIds = (clients ?? []).map((client) => client.id);

    if (clientIds.length === 0) {
      return NextResponse.json(
        { error: "You do not have access to this event." },
        { status: 403 }
      );
    }

    const { data: accessRows, error: accessError } = await admin
      .from("client_event_access")
      .select("event_id,owner_id")
      .in("client_id", clientIds)
      .eq("event_id", eventId)
      .is("revoked_at", null);

    if (accessError) {
      throw new Error("Unable to verify event access.");
    }

    const allowedOwners = new Set(
      (accessRows ?? []).map((row) => row.owner_id)
    );

    if (allowedOwners.size === 0) {
      return NextResponse.json(
        { error: "You do not have access to this event." },
        { status: 403 }
      );
    }

    const { data: event, error: eventError } = await admin
      .from("events")
      .select("id,owner_id,status")
      .eq("id", eventId)
      .maybeSingle();

    if (
      eventError ||
      !event ||
      event.status !== "published" ||
      !allowedOwners.has(event.owner_id)
    ) {
      return NextResponse.json(
        { error: "Event not available." },
        { status: 404 }
      );
    }

    const { data: photos, error: photosError } = await admin
      .from("photos")
      .select(
        "id,file_name,media_type,branded_object_path,sort_order,created_at"
      )
      .eq("event_id", eventId)
      .eq("owner_id", event.owner_id)
      .eq("media_type", "image")
      .eq("client_download_enabled", true)
      .not("branded_object_path", "is", null)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(100);

    if (photosError) {
      throw new Error("Unable to load event photographs.");
    }

    const results = await Promise.all(
      (photos ?? []).map(async (photo) => {
        const path = photo.branded_object_path;

        if (
          !path ||
          !isSafeBrandedPath(path, event.owner_id, eventId)
        ) {
          console.warn(
            "Skipped invalid branded photo path:",
            photo.id
          );
          return null;
        }

        const { data, error } = await admin.storage
          .from("event-media")
          .createSignedUrl(path, 120);

        if (error || !data?.signedUrl) return null;

        const { data: downloadData, error: downloadError } =
          await admin.storage
            .from("event-media")
            .createSignedUrl(path, 120, {
              download: `mahamaya-${photo.id}.webp`,
            });

        return {
          id: photo.id,
          name: photo.file_name,
          kind: photo.media_type,
          url: data.signedUrl,
          downloadUrl: downloadError
            ? null
            : downloadData?.signedUrl ?? null,
        };
      })
    );

    return NextResponse.json(
      { photos: results.filter(Boolean) },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch (error) {
    console.error("Client photo API error:", error);

    return NextResponse.json(
      { error: "Unable to load your photographs right now." },
      { status: 500 }
    );
  }
}
