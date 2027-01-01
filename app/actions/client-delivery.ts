"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";

export async function attachBrandedPhotoAction(input: {
  eventId: string;
  photoId: string;
  objectPath: string;
}) {
  try {
    const { supabase, user } = await requireOwner();

    const prefix = `${user.id}/${input.eventId}/branded/`;

    if (
      !input.objectPath.startsWith(prefix) ||
      input.objectPath.includes("..")
    ) {
      return { ok: false, error: "Invalid branded-photo path." };
    }

    const { data: photo, error: photoError } = await supabase
      .from("photos")
      .select("id")
      .eq("id", input.photoId)
      .eq("event_id", input.eventId)
      .maybeSingle();

    if (photoError || !photo) {
      return { ok: false, error: "Original photo not found." };
    }

    const admin = createAdminClient();
    const folder = `${user.id}/${input.eventId}/branded`;

    const { data: objects, error: storageError } = await admin.storage
      .from("event-media")
      .list(folder, { limit: 1000 });

    if (storageError) {
      throw storageError;
    }

    const fileName = input.objectPath.slice(folder.length + 1);

    if (
      !fileName ||
      fileName.includes("/") ||
      !objects?.some((object) => object.name === fileName)
    ) {
      return {
        ok: false,
        error: "Branded file was not found in private storage.",
      };
    }

    const { error } = await supabase
      .from("photos")
      .update({
        branded_object_path: input.objectPath,
        client_download_enabled: false,
      })
      .eq("id", input.photoId)
      .eq("event_id", input.eventId);

    if (error) throw error;

    revalidatePath(`/studio/events/${input.eventId}`);
    revalidatePath(`/my-library/${input.eventId}`);

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error
        ? error.message
        : "Could not attach branded photo.",
    };
  }
}

export async function setClientPhotoDownloadAction(input: {
  eventId: string;
  photoId: string;
  enabled: boolean;
}) {
  try {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.eventId) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.photoId) ||
      typeof input.enabled !== "boolean"
    ) {
      return { ok: false, error: "Invalid photo or event details." };
    }

    const { supabase, user } = await requireOwner();

    const { data: photo, error: photoError } = await supabase
      .from("photos")
      .select("id,owner_id,media_type,branded_object_path")
      .eq("id", input.photoId)
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (photoError || !photo || photo.owner_id !== user.id) {
      return { ok: false, error: "Photo not found or access denied." };
    }

    if (input.enabled) {
      const path = photo.branded_object_path;
      const prefix = `${user.id}/${input.eventId}/branded/`;

      if (
        photo.media_type !== "image" ||
        !path ||
        !path.startsWith(prefix)
      ) {
        return {
          ok: false,
          error: "Generate a valid branded photograph before enabling downloads.",
        };
      }

      const filename = path.slice(prefix.length);

      if (
        !filename ||
        filename.includes("/") ||
        filename.includes("..") ||
        !/^[a-zA-Z0-9_-]+\.webp$/i.test(filename)
      ) {
        return {
          ok: false,
          error: "The branded photograph path is invalid.",
        };
      }

      const admin = createAdminClient();

      const { data: files, error: storageError } = await admin.storage
        .from("event-media")
        .list(`${user.id}/${input.eventId}/branded`, {
          search: filename,
          limit: 100,
        });

      if (storageError) {
        throw new Error("Could not verify the branded photograph in storage.");
      }

      const exists = (files ?? []).some((file) => file.name === filename);

      if (!exists) {
        return {
          ok: false,
          error: "The branded photograph is missing from storage. Generate it again.",
        };
      }
    }

    const { error } = await supabase
      .from("photos")
      .update({ client_download_enabled: input.enabled })
      .eq("id", input.photoId)
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id);

    if (error) throw error;

    revalidatePath(`/studio/events/${input.eventId}`);
    revalidatePath(`/my-library/${input.eventId}`);

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not update client download setting.",
    };
  }
}
