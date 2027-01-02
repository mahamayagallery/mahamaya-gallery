"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";

function validId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function confirmEventOwner(eventId: string, supabase: Awaited<ReturnType<typeof requireOwner>>["supabase"]) {
  if (!validId(eventId)) throw new Error("Invalid event.");
  const { data, error } = await supabase.from("events").select("id").eq("id", eventId).maybeSingle();
  if (error || !data) throw new Error("Event not found.");
}

export async function createGalleryFolderAction(input: { eventId: string; name: string }) {
  try {
    const { supabase, user } = await requireOwner();
    const name = input.name.trim();
    if (name.length < 1 || name.length > 60) throw new Error("Folder name must be 1–60 characters.");
    await confirmEventOwner(input.eventId, supabase);
    const { data: folder, error } = await supabase.from("gallery_folders").insert({
      owner_id: user.id,
      event_id: input.eventId,
      name,
    }).select("id").single();
    if (error) {
      if (error.code === "23505") throw new Error("A folder with this name already exists in this event.");
      throw new Error(error.message);
    }
    revalidatePath(`/studio/events/${input.eventId}`);
    return { ok: true, folderId: folder.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not create folder." };
  }
}

export async function renameGalleryFolderAction(input: { eventId: string; folderId: string; name: string }) {
  try {
    const { supabase } = await requireOwner();
    const name = input.name.trim();
    if (!validId(input.folderId) || name.length < 1 || name.length > 60) throw new Error("Check the folder name.");
    await confirmEventOwner(input.eventId, supabase);
    const { error } = await supabase.from("gallery_folders")
      .update({ name, updated_at: new Date().toISOString() })
      .eq("id", input.folderId)
      .eq("event_id", input.eventId);
    if (error) {
      if (error.code === "23505") throw new Error("A folder with this name already exists in this event.");
      throw new Error(error.message);
    }
    revalidatePath(`/studio/events/${input.eventId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not rename folder." };
  }
}

export async function deleteGalleryFolderAction(input: { eventId: string; folderId: string }) {
  try {
    const { supabase } = await requireOwner();
    if (!validId(input.folderId)) throw new Error("Invalid folder.");
    await confirmEventOwner(input.eventId, supabase);
    const { error } = await supabase.from("gallery_folders")
      .delete()
      .eq("id", input.folderId)
      .eq("event_id", input.eventId);
    if (error) throw new Error(error.message);
    // The migration uses ON DELETE SET NULL, so the photos remain in the event as Unsorted.
    revalidatePath(`/studio/events/${input.eventId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not delete folder." };
  }
}

export async function assignPhotoFolderAction(input: { eventId: string; photoId: string; folderId: string | null }) {
  try {
    const { supabase } = await requireOwner();
    if (!validId(input.photoId)) throw new Error("Invalid photograph.");
    await confirmEventOwner(input.eventId, supabase);
    if (input.folderId) {
      if (!validId(input.folderId)) throw new Error("Invalid folder.");
      const { data: folder } = await supabase.from("gallery_folders")
        .select("id")
        .eq("id", input.folderId)
        .eq("event_id", input.eventId)
        .maybeSingle();
      if (!folder) throw new Error("That folder does not belong to this event.");
    }
    const { error } = await supabase.from("photos")
      .update({ folder_id: input.folderId })
      .eq("id", input.photoId)
      .eq("event_id", input.eventId);
    if (error) throw new Error(error.message);
    revalidatePath(`/studio/events/${input.eventId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not move photograph." };
  }
}

export async function setPhotoFeaturedAction(input: { eventId: string; photoId: string; featured: boolean }) {
  try {
    const { supabase } = await requireOwner();
    if (!validId(input.photoId)) throw new Error("Invalid photograph.");
    await confirmEventOwner(input.eventId, supabase);
    const { error } = await supabase.from("photos")
      .update({ is_featured: Boolean(input.featured) })
      .eq("id", input.photoId)
      .eq("event_id", input.eventId);
    if (error) throw new Error(error.message);
    revalidatePath(`/studio/events/${input.eventId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not update highlight." };
  }
}


export async function bulkUpdateGalleryPhotosAction(input: {
  eventId: string;
  photoIds: string[];
  folderId?: string | null;
  featured?: boolean;
}) {
  try {
    const { supabase, user } = await requireOwner();
    await confirmEventOwner(input.eventId, supabase);

    const ids = [...new Set(input.photoIds)];
    if (!ids.length || ids.length > 200 || ids.some((id) => !validId(id))) {
      throw new Error("Select between 1 and 200 valid media items.");
    }

    const { data: rows, error: rowsError } = await supabase
      .from("photos")
      .select("id")
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id)
      .in("id", ids);

    if (rowsError) throw rowsError;
    if (!rows || rows.length !== ids.length) {
      throw new Error("Some selected media are unavailable or access was denied.");
    }

    const updates: Record<string, unknown> = {};

    if (Object.prototype.hasOwnProperty.call(input, "folderId")) {
      if (input.folderId) {
        if (!validId(input.folderId)) throw new Error("Invalid destination folder.");
        const { data: folder } = await supabase
          .from("gallery_folders")
          .select("id")
          .eq("id", input.folderId)
          .eq("event_id", input.eventId)
          .eq("owner_id", user.id)
          .maybeSingle();

        if (!folder) throw new Error("Destination folder does not belong to this event.");
      }
      updates.folder_id = input.folderId ?? null;
    }

    if (typeof input.featured === "boolean") {
      updates.is_featured = input.featured;
    }

    if (!Object.keys(updates).length) throw new Error("No bulk action was selected.");

    const { error } = await supabase
      .from("photos")
      .update(updates)
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id)
      .in("id", ids);

    if (error) throw error;

    revalidatePath(`/studio/events/${input.eventId}`);
    return { ok: true, count: ids.length };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Bulk update failed.",
    };
  }
}
