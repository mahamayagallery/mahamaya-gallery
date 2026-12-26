import {
  CreateCollectionCommand,
  DeleteFacesCommand,
  DescribeCollectionCommand,
  IndexFacesCommand,
  RekognitionClient,
} from "@aws-sdk/client-rekognition";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const region = process.env.AWS_REGION || process.env.AWS_REKOGNITION_REGION || "ap-south-1";
const rekognition = new RekognitionClient({ region });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function collectionId(eventId) {
  return `mahamaya-${eventId.replace(/-/g, "").toLowerCase()}`;
}

async function ensureCollection(CollectionId) {
  try {
    await rekognition.send(new DescribeCollectionCommand({ CollectionId }));
  } catch (error) {
    if (error?.name !== "ResourceNotFoundException") throw error;
    try {
      await rekognition.send(new CreateCollectionCommand({ CollectionId }));
    } catch (createError) {
      if (createError?.name !== "ResourceAlreadyExistsException") throw createError;
    }
  }
}

async function prepareJpeg(input) {
  let width = 4096;
  let quality = 88;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const output = await sharp(input, { failOn: "none", limitInputPixels: 120_000_000 })
      .rotate()
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
    if (output.byteLength <= 4_800_000) return output;
    quality = Math.max(55, quality - 6);
    if (attempt % 2 === 1) width = Math.max(1200, Math.floor(width * 0.82));
  }
  throw new Error("Image could not be compressed below the Rekognition 5 MB limit.");
}

async function updateStatus(photoId, status, extra = {}) {
  const { error } = await supabase.from("photos").update({
    face_index_status: status,
    face_indexed_at: status === "indexed" || status === "no_faces" ? new Date().toISOString() : null,
    face_index_error: null,
    ...extra,
  }).eq("id", photoId);
  if (error) throw error;
}

async function processPhoto(job) {
  const { data: photo, error: photoError } = await supabase.from("photos")
    .select("id,event_id,object_path,face_index_status").eq("id", job.photoId).eq("event_id", job.eventId).maybeSingle();
  if (photoError) throw photoError;
  // The owner may have deleted this photo/event while the queue message was waiting.
  if (!photo || photo.object_path !== job.objectPath) return;
  // SQS is at-least-once delivery. Skip a duplicate message after a prior
  // successful attempt has already committed its terminal photo status.
  if (["indexed", "no_faces", "not_applicable"].includes(photo.face_index_status)) return;
  const CollectionId = collectionId(job.eventId);
  await ensureCollection(CollectionId);
  const { data: existing, error: existingError } = await supabase.from("photo_faces")
    .select("provider_face_id").eq("photo_id", job.photoId);
  if (existingError) throw existingError;
  const oldIds = (existing ?? []).map((row) => row.provider_face_id).filter(Boolean);
  for (let i = 0; i < oldIds.length; i += 4000) {
    try {
      await rekognition.send(new DeleteFacesCommand({ CollectionId, FaceIds: oldIds.slice(i, i + 4000) }));
    } catch (deleteError) {
      if (deleteError?.name !== "ResourceNotFoundException") throw deleteError;
    }
  }
  const { error: clearError } = await supabase.from("photo_faces").delete().eq("photo_id", job.photoId);
  if (clearError) throw clearError;

  const { data: file, error: downloadError } = await supabase.storage.from("event-media").download(job.objectPath);
  if (downloadError || !file) throw new Error(downloadError?.message || "Could not download the event image from private storage.");
  const jpeg = await prepareJpeg(Buffer.from(await file.arrayBuffer()));
  const response = await rekognition.send(new IndexFacesCommand({
    CollectionId,
    Image: { Bytes: jpeg },
    ExternalImageId: job.photoId,
    MaxFaces: 100,
    QualityFilter: "AUTO",
  }));
  const indexedFaceIds = [];
  const faces = (response.FaceRecords ?? []).flatMap((record, faceIndex) => {
    const face = record.Face;
    if (!face?.FaceId) return [];
    indexedFaceIds.push(face.FaceId);
    return [{
      event_id: job.eventId,
      photo_id: job.photoId,
      face_index: faceIndex,
      provider: "aws_rekognition",
      provider_face_id: face.FaceId,
      confidence: face.Confidence ?? null,
      bounding_box: face.BoundingBox ?? null,
    }];
  });
  try {
    if (faces.length) {
      const { error: insertError } = await supabase.from("photo_faces").insert(faces);
      if (insertError) throw insertError;
    }
    await updateStatus(job.photoId, faces.length ? "indexed" : "no_faces");
  } catch (saveError) {
    if (indexedFaceIds.length) {
      try {
        await rekognition.send(new DeleteFacesCommand({ CollectionId, FaceIds: indexedFaceIds }));
        await supabase.from("photo_faces").delete().eq("photo_id", job.photoId);
      } catch (cleanupError) {
        console.error("Could not roll back partially indexed Rekognition faces", cleanupError);
      }
    }
    throw saveError;
  }
}

export const handler = async (event) => {
  for (const record of event.Records ?? []) {
    const job = JSON.parse(record.body);
    try {
      await processPhoto(job);
    } catch (error) {
      const attempts = Number(record.attributes?.ApproximateReceiveCount || 1);
      if (attempts >= 4) {
        await updateStatus(job.photoId, "failed", {
          face_index_error: error instanceof Error ? error.message.slice(0, 500) : "Cloud indexing failed after retries.",
        });
        // Fail the delivery after recording a terminal state; SQS moves it to the configured DLQ.
        throw error;
      }
      throw error;
    }
  }
  return { batchItemFailures: [] };
};
