import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { supabase, user } = await requireOwner();
    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get("eventId");

    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required." }, { status: 400 });
    }

    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("id")
      .eq("id", eventId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (eventError || !event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const { data: folders, error } = await supabase
      .from("gallery_folders")
      .select("id,name,sort_order")
      .eq("event_id", eventId)
      .eq("owner_id", user.id)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    return NextResponse.json(
      { folders: folders ?? [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Unable to load folders." }, { status: 401 });
  }
}
