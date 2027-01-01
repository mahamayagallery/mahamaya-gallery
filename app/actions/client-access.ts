"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";

export async function revokeClientEventAccessAction(formData: FormData) {
  const { supabase, user } = await requireOwner();

  const clientId = String(formData.get("client_id") || "").trim();
  const eventId = String(formData.get("event_id") || "").trim();

  if (!clientId || !eventId) {
    throw new Error("Client and event are required.");
  }

  const [{ data: client }, { data: event }] = await Promise.all([
    supabase
      .from("clients")
      .select("id")
      .eq("id", clientId)
      .eq("owner_id", user.id)
      .maybeSingle(),
    supabase
      .from("events")
      .select("id")
      .eq("id", eventId)
      .eq("owner_id", user.id)
      .maybeSingle(),
  ]);

  if (!client || !event) {
    throw new Error("Client or event not found.");
  }

  const revokedAt = new Date().toISOString();

  const { error: accessError } = await supabase
    .from("client_event_access")
    .update({ revoked_at: revokedAt })
    .eq("owner_id", user.id)
    .eq("client_id", clientId)
    .eq("event_id", eventId)
    .is("revoked_at", null);

  if (accessError) throw accessError;

  const { error: invitationError } = await supabase
    .from("client_invitations")
    .update({ revoked_at: revokedAt })
    .eq("owner_id", user.id)
    .eq("client_id", clientId)
    .eq("event_id", eventId)
    .is("accepted_at", null)
    .is("revoked_at", null);

  if (invitationError) throw invitationError;

  revalidatePath("/studio/clients");
  revalidatePath("/my-library");
  revalidatePath(`/g`);
}
