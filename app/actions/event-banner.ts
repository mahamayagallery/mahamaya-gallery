"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";

export async function saveEventBannerAction(
  eventId: string,
  objectPath: string | null
) {
  try {
    const { supabase, user } = await requireOwner();

    if (!/^[0-9a-f-]{36}$/i.test(eventId)) {
      return { ok: false, error: "Invalid event." };
    }

    if (
      objectPath &&
      (!objectPath.startsWith(`${user.id}/${eventId}/banner/`) ||
        objectPath.includes("..") ||
        !objectPath.endsWith(".webp"))
    ) {
      return { ok: false, error: "Invalid banner storage path." };
    }

    const { data: event, error: lookupError } = await supabase
      .from("events")
      .select("id,slug,cover_path")
      .eq("id", eventId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (lookupError || !event) {
      return { ok: false, error: "Event not found or access denied." };
    }

    const { error } = await supabase
      .from("events")
      .update({ cover_path: objectPath })
      .eq("id", eventId)
      .eq("owner_id", user.id);

    if (error) return { ok: false, error: error.message };

    if (
      event.cover_path &&
      event.cover_path !== objectPath &&
      event.cover_path.startsWith(`${user.id}/${eventId}/banner/`)
    ) {
      await supabase.storage.from("event-media").remove([event.cover_path]);
    }

    revalidatePath("/studio");
    revalidatePath("/studio/events");
    revalidatePath(`/studio/events/${eventId}`);
    revalidatePath(`/g/${event.slug}`);
    revalidatePath("/");

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not save banner.",
    };
  }
}
