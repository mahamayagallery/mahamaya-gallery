import "server-only";
import {
  CreateCollectionCommand,
  DeleteCollectionCommand,
  DeleteFacesCommand,
  DescribeCollectionCommand,
  IndexFacesCommand,
  RekognitionClient,
  SearchFacesByImageCommand,
  type FaceMatch,
} from "@aws-sdk/client-rekognition";
import { SendMessageBatchCommand, SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/server";

const REGION = process.env.AWS_REKOGNITION_REGION || "ap-south-1";
const QUEUE_URL = process.env.AWS_FACE_INDEX_QUEUE_URL;
let rekognition: RekognitionClient | undefined;
let sqs: SQSClient | undefined;

function hasAwsCredentials() {
  const staticCredentials = Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
  const roleCredentials = Boolean(
    process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.AWS_CONTAINER_CREDENTIALS_RELATIVE_URI || process.env.AWS_WEB_IDENTITY_TOKEN_FILE ||
    process.env.AWS_PROFILE
  );
  return staticCredentials || roleCredentials;
}

export function faceSearchConfigured() {
  return Boolean(REGION && hasAwsCredentials());
}

export function faceQueueConfigured() {
  return Boolean(QUEUE_URL && faceSearchConfigured());
}

function getRekognition() {
  if (!faceSearchConfigured()) throw new Error("Cloud face recognition is not configured. Add AWS Rekognition credentials and region to the server environment.");
  if (!rekognition) {
    const credentials = process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY }
      : undefined;
    rekognition = new RekognitionClient({ region: REGION, credentials });
  }
  return rekognition;
}

function getSqs() {
  if (!sqs) {
    const credentials = process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY }
      : undefined;
    sqs = new SQSClient({ region: REGION, credentials });
  }
  return sqs;
}

export function eventCollectionId(eventId: string) {
  return `mahamaya-${eventId.replace(/-/g, "").toLowerCase()}`;
}

async function ensureEventCollection(eventId: string) {
  const client = getRekognition();
  const CollectionId = eventCollectionId(eventId);
  try {
    await client.send(new DescribeCollectionCommand({ CollectionId }));
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name !== "ResourceNotFoundException") throw error;
    try {
      await client.send(new CreateCollectionCommand({ CollectionId }));
    } catch (createError) {
      if (!(createError instanceof Error) || createError.name !== "ResourceAlreadyExistsException") throw createError;
    }
  }
  return CollectionId;
}

/** Rekognition accepts JPEG/PNG and at most 5 MB when bytes are sent directly. */
export async function toRekognitionJpeg(input: Buffer) {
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
  throw new Error("This image could not be prepared under the 5 MB cloud-recognition limit. Upload a smaller JPEG or PNG.");
}

async function removeExistingPhotoFaces(eventId: string, photoId: string) {
  const admin = createAdminClient();
  const { data: existing, error } = await admin.from("photo_faces").select("provider_face_id").eq("photo_id", photoId);
  if (error) throw error;
  const ids = (existing ?? []).map((row) => row.provider_face_id).filter(Boolean);
  const CollectionId = eventCollectionId(eventId);
  for (let start = 0; start < ids.length; start += 4000) {
    try {
      await getRekognition().send(new DeleteFacesCommand({ CollectionId, FaceIds: ids.slice(start, start + 4000) }));
    } catch (deleteError) {
      // The collection may already have been deleted from AWS; in that case the
      // provider-side templates are already gone and the local mapping is stale.
      if (!(deleteError instanceof Error) || deleteError.name !== "ResourceNotFoundException") throw deleteError;
    }
  }
  const { error: deleteError } = await admin.from("photo_faces").delete().eq("photo_id", photoId);
  if (deleteError) throw deleteError;
}

export async function indexPhotoFromStorage(input: { eventId: string; photoId: string; objectPath: string }) {
  const admin = createAdminClient();
  let indexedCollectionId: string | undefined;
  let newlyIndexedFaceIds: string[] = [];
  try {
    if (!faceSearchConfigured()) throw new Error("AWS Rekognition credentials are not configured.");
    const CollectionId = await ensureEventCollection(input.eventId);
    indexedCollectionId = CollectionId;
    const { data: file, error: downloadError } = await admin.storage.from("event-media").download(input.objectPath);
    if (downloadError || !file) throw new Error(downloadError?.message || "Could not read the original event image.");
    const jpeg = await toRekognitionJpeg(Buffer.from(await file.arrayBuffer()));
    await removeExistingPhotoFaces(input.eventId, input.photoId);
    const response = await getRekognition().send(new IndexFacesCommand({
      CollectionId,
      Image: { Bytes: jpeg },
      ExternalImageId: input.photoId,
      MaxFaces: 100,
      QualityFilter: "AUTO",
    }));
    const faceRecords = (response.FaceRecords ?? []).flatMap((record, faceIndex) => {
      const face = record.Face;
      if (!face?.FaceId) return [];
      newlyIndexedFaceIds.push(face.FaceId);
      return [{
        event_id: input.eventId,
        photo_id: input.photoId,
        face_index: faceIndex,
        provider: "aws_rekognition",
        provider_face_id: face.FaceId,
        confidence: face.Confidence ?? null,
        bounding_box: face.BoundingBox ?? null,
      }];
    });
    if (faceRecords.length) {
      const { error: insertError } = await admin.from("photo_faces").insert(faceRecords);
      if (insertError) throw insertError;
    }
    const status = faceRecords.length ? "indexed" : "no_faces";
    const { error: statusError } = await admin.from("photos").update({
      face_index_status: status,
      face_indexed_at: new Date().toISOString(),
      face_index_error: null,
    }).eq("id", input.photoId).eq("event_id", input.eventId);
    if (statusError) throw statusError;
    newlyIndexedFaceIds = [];
    return { status, faces: faceRecords.length };
  } catch (error) {
    if (indexedCollectionId && newlyIndexedFaceIds.length) {
      try {
        await getRekognition().send(new DeleteFacesCommand({ CollectionId: indexedCollectionId, FaceIds: newlyIndexedFaceIds }));
        await admin.from("photo_faces").delete().eq("photo_id", input.photoId);
      } catch (cleanupError) {
        console.error("Mahamaya Gallery could not roll back a partially indexed cloud photo", cleanupError);
      }
    }
    const message = error instanceof Error ? error.message.slice(0, 500) : "Cloud face indexing failed.";
    await admin.from("photos").update({ face_index_status: "failed", face_index_error: message }).eq("id", input.photoId).eq("event_id", input.eventId);
    throw error;
  }
}

export async function enqueuePhotoForFaceIndex(input: { eventId: string; photoId: string; objectPath: string }) {
  const admin = createAdminClient();
  if (!faceSearchConfigured()) {
    await admin.from("photos").update({ face_index_status: "pending", face_index_error: "AWS Rekognition is not configured yet." }).eq("id", input.photoId);
    return { status: "pending" as const };
  }
  if (QUEUE_URL) {
    const { error: statusError } = await admin.from("photos").update({ face_index_status: "queued", face_index_error: null }).eq("id", input.photoId);
    if (statusError) throw statusError;
    try {
      await getSqs().send(new SendMessageCommand({ QueueUrl: QUEUE_URL, MessageBody: JSON.stringify(input) }));
      return { status: "queued" as const };
    } catch (error) {
      await admin.from("photos").update({ face_index_status: "failed", face_index_error: "Could not submit the photo to the AWS indexing queue." }).eq("id", input.photoId);
      throw error;
    }
  }
  return await indexPhotoFromStorage(input);
}

export async function enqueuePhotosForFaceIndex(photos: { eventId: string; photoId: string; objectPath: string }[]) {
  const admin = createAdminClient();
  if (!photos.length) return { submitted: 0, failed: 0 };
  if (!faceSearchConfigured()) {
    await admin.from("photos").update({ face_index_status: "pending", face_index_error: "AWS Rekognition is not configured yet." }).in("id", photos.map((photo) => photo.photoId));
    return { submitted: 0, failed: photos.length };
  }
  if (QUEUE_URL) {
    let submitted = 0;
    let failed = 0;
    const allPhotoIds = photos.map((photo) => photo.photoId);
    const { error: markError } = await admin.from("photos").update({ face_index_status: "queued", face_index_error: null }).in("id", allPhotoIds);
    if (markError) throw markError;
    for (let start = 0; start < photos.length; start += 10) {
      const chunk = photos.slice(start, start + 10);
      try {
        const response = await getSqs().send(new SendMessageBatchCommand({
          QueueUrl: QUEUE_URL,
          Entries: chunk.map((photo, index) => ({ Id: String(index), MessageBody: JSON.stringify(photo) })),
        }));
        const successfulIds = new Set((response.Successful ?? []).map((item) => item.Id));
        const failedIds = (response.Failed ?? []).map((item) => item.Id);
        const successfulPhotoIds = chunk.filter((_, index) => successfulIds.has(String(index))).map((photo) => photo.photoId);
        const failedPhotoIds = chunk.filter((_, index) => failedIds.includes(String(index))).map((photo) => photo.photoId);
        submitted += successfulPhotoIds.length;
        failed += failedPhotoIds.length;
        if (failedPhotoIds.length) {
          const { error } = await admin.from("photos").update({ face_index_status: "failed", face_index_error: "The SQS service rejected this indexing message." }).in("id", failedPhotoIds);
          if (error) throw error;
        }
      } catch (error) {
        const failedPhotoIds = chunk.map((photo) => photo.photoId);
        await admin.from("photos").update({ face_index_status: "failed", face_index_error: "Could not submit this photo batch to the AWS indexing queue." }).in("id", failedPhotoIds);
        failed += chunk.length;
      }
    }
    return { submitted, failed };
  }
  let submitted = 0;
  let failed = 0;
  for (const photo of photos) {
    try { await indexPhotoFromStorage(photo); submitted += 1; }
    catch { failed += 1; }
  }
  return { submitted, failed };
}

export async function searchEventFaces(eventId: string, selfie: Buffer): Promise<FaceMatch[]> {
  const client = getRekognition();
  const CollectionId = eventCollectionId(eventId);
  const jpeg = await toRekognitionJpeg(selfie);
  const configuredThreshold = Number(process.env.AWS_REKOGNITION_MATCH_THRESHOLD || 85);
  const threshold = Number.isFinite(configuredThreshold) ? Math.min(100, Math.max(0, configuredThreshold)) : 85;
  try {
    const response = await client.send(new SearchFacesByImageCommand({
      CollectionId,
      Image: { Bytes: jpeg },
      FaceMatchThreshold: threshold,
      MaxFaces: 100,
      QualityFilter: "AUTO",
    }));
    return response.FaceMatches ?? [];
  } catch (error) {
    if (error instanceof Error && error.name === "ResourceNotFoundException") return [];
    throw error;
  }
}

export async function deletePhotoFaceRecords(eventId: string, photoId: string) {
  await removeExistingPhotoFaces(eventId, photoId);
}

export async function deleteEventFaceCollection(eventId: string) {
  if (!faceSearchConfigured()) throw new Error("Configure AWS Rekognition before deleting provider-side face data.");
  try {
    await getRekognition().send(new DeleteCollectionCommand({ CollectionId: eventCollectionId(eventId) }));
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "ResourceNotFoundException") throw error;
  }
}
