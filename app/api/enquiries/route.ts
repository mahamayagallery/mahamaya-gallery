import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const name = String(body.name ?? "").trim().slice(0, 120);
    const phone = String(body.phone ?? "").trim().slice(0, 40);
    const email = String(body.email ?? "").trim().slice(0, 200);
    const service = String(body.service ?? "").trim().slice(0, 160);
    const eventDate = String(body.eventDate ?? "").trim().slice(0, 40);
    const location = String(body.location ?? "").trim().slice(0, 160);
    const notes = String(body.notes ?? "").trim().slice(0, 2000);
    if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || service.length < 2) {
      return NextResponse.json({ error: "Name, valid phone number, and service are required." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: owner, error: ownerError } = await admin.from("app_owner").select("id").limit(1).maybeSingle();
    if (ownerError || !owner) throw new Error("Studio enquiry receiver is not configured.");
    const { data, error } = await admin.from("studio_enquiries").insert({
      owner_id: owner.id, name, phone, email, service,
      event_date: eventDate, location, notes, status: "New",
    }).select("id").single();
    if (error) throw error;
    return NextResponse.json({ enquiry: { id: data.id } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not send your enquiry. Please try again or contact the studio directly." }, { status: 503 });
  }
}
