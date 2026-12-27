"use server";

import { setEventFaceIndexingAuthorizationAction } from "@/app/actions";

export async function setEventFaceIndexingAuthorizationFormAction(
  formData: FormData
): Promise<void> {
  const result = await setEventFaceIndexingAuthorizationAction(formData);

  if (!result.ok) {
    throw new Error(result.error || "Could not save event face-indexing permission.");
  }
}
