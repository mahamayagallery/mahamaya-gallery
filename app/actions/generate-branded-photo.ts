"use server";

import "server-only";

import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isSafeOriginalPath(
  path: string,
  ownerId: string,
  eventId: string
) {
  const prefix = `${ownerId}/${eventId}/`;

  if (!path.startsWith(prefix)) return false;

  const filename = path.slice(prefix.length);

  return (
    filename.length > 0 &&
    !filename.includes("/") &&
    !filename.includes("..") &&
    !filename.startsWith("branded/")
  );
}

function isSafeBrandedPath(
  path: string | null,
  ownerId: string,
  eventId: string
) {
  if (!path) return false;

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

export async function generateBrandedPhotoAction(input: {
  eventId: string;
  photoId: string;
}) {
  let uploadedPath: string | null = null;

  try {
    if (
      !UUID_PATTERN.test(input.eventId) ||
      !UUID_PATTERN.test(input.photoId)
    ) {
      throw new Error("Invalid event or photograph.");
    }

    const { supabase, user } = await requireOwner();

    const { data: photo, error: photoError } = await supabase
      .from("photos")
      .select(
        "id,event_id,owner_id,object_path,file_name,mime_type,media_type,branded_object_path"
      )
      .eq("id", input.photoId)
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (photoError || !photo || photo.owner_id !== user.id) {
      throw new Error("Photo not found or access denied.");
    }

    if (photo.media_type !== "image") {
      throw new Error("Only photographs can be branded.");
    }

    const admin = createAdminClient();

    // Reuse an existing branded copy, including when its original is deleted.
    if (isSafeBrandedPath(photo.branded_object_path, user.id, input.eventId)) {
      const { data: existing, error: existingError } = await admin.storage
        .from("event-media")
        .download(photo.branded_object_path!);

      if (!existingError && existing) {
        return { ok: true };
      }
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(
        photo.mime_type
      )
    ) {
      throw new Error("Unsupported image format.");
    }

    if (
      !photo.object_path ||
      !isSafeOriginalPath(
        photo.object_path,
        user.id,
        input.eventId
      )
    ) {
      throw new Error("Original photograph path is invalid.");
    }

    const { data: original, error: downloadError } = await admin.storage
      .from("event-media")
      .download(photo.object_path);

    if (downloadError || !original) {
      throw new Error("Could not read the original photograph.");
    }

    const originalBuffer = Buffer.from(await original.arrayBuffer());

    if (originalBuffer.length === 0) {
      throw new Error("The original photograph is empty.");
    }

    if (originalBuffer.length > 45 * 1024 * 1024) {
      throw new Error("Photograph exceeds the 45 MB processing limit.");
    }

    // Apply EXIF orientation and resize before calculating watermark dimensions.
    const resized = await sharp(originalBuffer, {
      limitInputPixels: 100_000_000,
      failOn: "error",
    })
      .rotate()
      .resize({
        width: 2400,
        height: 2400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .toBuffer({ resolveWithObject: true });

    const width = resized.info.width;
    const height = resized.info.height;

    if (!width || !height) {
      throw new Error("Could not process photograph dimensions.");
    }

    const diagonalSize = Math.max(22, Math.round(width * 0.028));

    const watermarkSvg = `
      <svg
        width="${width}"
        height="${height}"
        viewBox="0 0 ${width} ${height}"
        xmlns="http://www.w3.org/2000/svg"
      >
        <text
          x="${width - Math.round(width * 0.045)}"
          y="${height - Math.round(height * 0.045)}"
          text-anchor="end"
          font-family="Arial, sans-serif"
          font-size="${diagonalSize}"
          font-weight="700"
          letter-spacing="3"
          fill="#ffffff"
          fill-opacity="0.32"
        >MAHAMAYA STUDIO</text>
      </svg>
    `;

    const brandedBuffer = await sharp(resized.data)
      .composite([
        {
          input: Buffer.from(watermarkSvg),
          top: 0,
          left: 0,
        },
      ])
      .webp({
        quality: 88,
        effort: 5,
      })
      .toBuffer();

    const path =
      `${user.id}/${input.eventId}/branded/` +
      `${input.photoId}-${randomUUID()}.webp`;

    uploadedPath = path;

    const { error: uploadError } = await admin.storage
      .from("event-media")
      .upload(path, brandedBuffer, {
        contentType: "image/webp",
        upsert: false,
      });

    if (uploadError) {
      throw new Error("Could not save branded photograph.");
    }

    const { error: updateError } = await supabase
      .from("photos")
      .update({
        branded_object_path: path,
        client_download_enabled: false,
      })
      .eq("id", input.photoId)
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id);

    if (updateError) {
      throw new Error("Could not attach branded photograph.");
    }

    // Remove the previous generated copy only after the new one is attached.
    const oldPath = photo.branded_object_path;

    if (
      oldPath &&
      oldPath !== path &&
      isSafeBrandedPath(oldPath, user.id, input.eventId)
    ) {
      const { error: cleanupError } = await admin.storage
        .from("event-media")
        .remove([oldPath]);

      if (cleanupError) {
        console.error(
          "Previous branded photo cleanup failed:",
          cleanupError
        );
      }
    }

    uploadedPath = null;

    revalidatePath(`/studio/events/${input.eventId}`);
    revalidatePath(`/my-library/${input.eventId}`);

    return { ok: true };
  } catch (error) {
    if (uploadedPath) {
      try {
        const admin = createAdminClient();
        await admin.storage.from("event-media").remove([uploadedPath]);
      } catch (cleanupError) {
        console.error("Failed to clean up generated photo:", cleanupError);
      }
    }

    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Branding failed.",
    };
  }
}
