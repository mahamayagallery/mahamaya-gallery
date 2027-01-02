"use server";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";
import { clientSchema, eventSchema, inquirySchema } from "@/lib/validation";
import { mediaKind, slugify } from "@/lib/format";
import { deleteEventFaceCollection, deletePhotoFaceRecords, faceSearchConfigured, indexPhotoFromStorage } from "@/lib/face-recognition";
import { generateBrandedPhotoAction } from "@/app/actions/generate-branded-photo";

export async function loginAction(formData:FormData) {
 const email=String(formData.get("email")||"").trim().toLowerCase();const password=String(formData.get("password")||"");
 const expected=process.env.OWNER_EMAIL?.trim().toLowerCase();if(!expected||email!==expected)redirect("/login?error=not-owner");
 const supabase=await createClient();const {error}=await supabase.auth.signInWithPassword({email,password});if(error)redirect("/login?error=invalid");
 const {data:{user}}=await supabase.auth.getUser();const {data:owner}=await supabase.from("app_owner").select("id").eq("id",user?.id??"").maybeSingle();if(!owner){await supabase.auth.signOut();throw new Error("Owner record is not configured. Follow supabase/OWNER_SETUP.md.");}redirect("/studio");
}
export async function logoutAction(){const supabase=await createClient();await supabase.auth.signOut();redirect("/login");}

export async function createEventAction(formData:FormData){
 const {supabase,user}=await requireOwner();
 const parsed=eventSchema.safeParse({
  title:String(formData.get("title") ?? ""),
  description:String(formData.get("description") ?? ""),
  event_date:String(formData.get("event_date") ?? ""),
  venue:String(formData.get("venue") ?? "")
 });
 if(!parsed.success)throw new Error(parsed.error.issues[0]?.message||"Invalid event details.");
 const value=parsed.data;
 const slug=`${slugify(value.title)}-${crypto.randomUUID().slice(0,6)}`;
 const {data,error}=await supabase.from("events").insert({
  owner_id:user.id,
  title:value.title,
  description:value.description||null,
  event_date:value.event_date||null,
  venue:value.venue||null,
  slug,
  guest_passcode_hash:null,
  status:"draft"
 }).select("id").single();
 if(error)throw new Error(error.message);

 const banner = formData.get("banner");
 if (banner instanceof File && banner.size > 0) {
  if (!["image/jpeg","image/png","image/webp"].includes(banner.type)) {
   await supabase.from("events").delete().eq("id",data.id);
   throw new Error("Banner must be JPG, PNG or WebP.");
  }
  if (banner.size > 10 * 1024 * 1024) {
   await supabase.from("events").delete().eq("id",data.id);
   throw new Error("Banner must be 10 MB or smaller.");
  }
  const ext = banner.type === "image/png" ? "png" : banner.type === "image/webp" ? "webp" : "jpg";
  const path = `${user.id}/${data.id}/banner/${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage.from("event-media").upload(path,banner,{
   contentType:banner.type,
   upsert:false
  });
  if (uploadError) {
   await supabase.from("events").delete().eq("id",data.id);
   throw new Error(`Banner upload failed: ${uploadError.message}`);
  }
  const { error: updateError } = await supabase.from("events").update({cover_path:path}).eq("id",data.id).eq("owner_id",user.id);
  if (updateError) {
   await supabase.storage.from("event-media").remove([path]);
   await supabase.from("events").delete().eq("id",data.id);
   throw new Error(`Could not save event banner: ${updateError.message}`);
  }
 }
 redirect(`/studio/events/${data.id}`);
}
export async function savePhotoMetadataAction(input:{eventId:string;objectPath:string;fileName:string;mimeType:string;sizeBytes:number;folderId?:string|null}) {
 try {
  const {supabase,user}=await requireOwner();
  if(!input.objectPath.startsWith(`${user.id}/${input.eventId}/`) || input.objectPath.includes("..")) return {ok:false,error:"Invalid upload path."};
  const {data:event}=await supabase.from("events").select("id,face_indexing_authorized").eq("id",input.eventId).eq("owner_id",user.id).maybeSingle();
  if(!event)return {ok:false,error:"Event not found."};
  if(input.folderId){
   const {data:folder}=await supabase.from("gallery_folders").select("id").eq("id",input.folderId).eq("event_id",input.eventId).eq("owner_id",user.id).maybeSingle();
   if(!folder)return {ok:false,error:"Selected folder does not belong to this event."};
  }
  const type=mediaKind(input.mimeType);
  const {data:photo,error}=await supabase.from("photos").insert({owner_id:user.id,event_id:input.eventId,object_path:input.objectPath,file_name:input.fileName,mime_type:input.mimeType,size_bytes:input.sizeBytes,media_type:type,folder_id:input.folderId||null,face_index_status:type==="image"?"pending":"not_applicable"}).select("id").single();
  if(error)return {ok:false,error:error.message};
  if(type==="image"){
   const branded=await generateBrandedPhotoAction({eventId:input.eventId,photoId:photo.id});
   if(!branded.ok){
    await supabase.from("photos").update({face_index_error:`Branding failed: ${branded.error||"Unknown error"}`.slice(0,500)}).eq("id",photo.id);
   } else if(event.face_indexing_authorized && faceSearchConfigured()){
    const admin=createAdminClient();
    const {data:stored,error:storedError}=await admin.from("photos").select("branded_object_path").eq("id",photo.id).eq("event_id",input.eventId).maybeSingle();
    if(storedError || !stored?.branded_object_path){
     await admin.from("photos").update({face_index_status:"failed",face_index_error:"Branded copy was not available for face indexing."}).eq("id",photo.id);
    } else {
     try {
      const indexingResult = await indexPhotoFromStorage({
       eventId:input.eventId,
       photoId:photo.id,
       objectPath:stored.branded_object_path
      });

      if (indexingResult.status !== "indexed" && indexingResult.status !== "no_faces") {
       throw new Error("Face indexing has not completed successfully; original retained.");
      }

      // Indexing completed successfully (including no_faces).
      const { error: prepareError } = await admin.from("photos")
       .update({ object_path: null, original_cleanup_path: input.objectPath })
       .eq("id", photo.id)
       .eq("event_id", input.eventId);

      if (prepareError) {
       console.error("Could not prepare original cleanup:", prepareError);
      } else {
       const { error: removalError } = await admin.storage
        .from("event-media")
        .remove([input.objectPath]);

       if (!removalError) {
        await admin.from("photos")
         .update({ original_cleanup_path: null, original_deleted_at: new Date().toISOString() })
         .eq("id", photo.id)
         .eq("event_id", input.eventId);
       } else {
        console.error("Original photo cleanup failed:", removalError);
       }
      }
     } catch(indexError) {
      console.error("Automatic branded-photo face indexing failed:",indexError);
     }
    }
   } else if(event.face_indexing_authorized){
    await createAdminClient().from("photos").update({face_index_status:"pending",face_index_error:"AWS Rekognition is not configured yet."}).eq("id",photo.id);
   }
  }
  revalidatePath(`/studio/events/${input.eventId}`);
  return {ok:true};
 } catch(error){return {ok:false,error:error instanceof Error?error.message:"Could not save photo record."};}
}
export async function setEventFaceIndexingAuthorizationAction(formData:FormData){
 try{
  const {supabase}=await requireOwner();
  const eventId=String(formData.get("event_id")||"");
  const authorized=String(formData.get("authorized")||"")==="true";
  const {data:event}=await supabase.from("events").select("id,slug,face_indexing_authorized").eq("id",eventId).maybeSingle();
  if(!event)throw new Error("Event not found.");
  if(!authorized){
   if(event.face_indexing_authorized && !faceSearchConfigured())throw new Error("Reconnect AWS Rekognition before disabling this event, so its cloud face collection can be deleted safely.");
   const {count:queued,error:queuedError}=await supabase.from("photos").select("id",{count:"exact",head:true}).eq("event_id",eventId).eq("face_index_status","queued");
   if(queuedError)throw queuedError;
   if(queued)throw new Error("Wait for queued AWS indexing jobs to finish before disabling face indexing.");
   const {count:faces,error:facesError}=await supabase.from("photo_faces").select("id",{count:"exact",head:true}).eq("event_id",eventId);
   if(facesError)throw facesError;
   if(faces){if(!faceSearchConfigured())throw new Error("Configure AWS Rekognition before deleting existing provider-side face data.");await deleteEventFaceCollection(eventId);}
   else if(faceSearchConfigured())await deleteEventFaceCollection(eventId);
   const admin=createAdminClient();
   const {error:faceError}=await admin.from("photo_faces").delete().eq("event_id",eventId);if(faceError)throw faceError;
   const {error:consentError}=await admin.from("face_search_consents").delete().eq("event_id",eventId);if(consentError)throw consentError;
   const {error:limitError}=await admin.from("face_search_rate_limits").delete().eq("event_id",eventId);if(limitError)throw limitError;
   const {error:resetError}=await admin.from("photos").update({face_index_status:"pending",face_indexed_at:null,face_index_error:null}).eq("event_id",eventId).eq("media_type","image");if(resetError)throw resetError;
  }
  const {error}=await supabase.from("events").update({face_indexing_authorized:authorized,face_indexing_authorized_at:authorized?new Date().toISOString():null}).eq("id",eventId);
  if(error)throw error;
  revalidatePath(`/studio/events/${eventId}`);revalidatePath(`/g/${event.slug}`);
  return {ok:true};
 }catch(error){return {ok:false,error:error instanceof Error?error.message:"Could not update the event face-indexing permission."};}
}

export async function updateEventStatusAction(eventId:string,status:"draft"|"published"|"archived") {
 try{const {supabase}=await requireOwner();const {error}=await supabase.from("events").update({status}).eq("id",eventId);if(error)throw error;revalidatePath("/studio/events");revalidatePath(`/studio/events/${eventId}`);revalidatePath("/");return {ok:true};}catch(error){return {ok:false,error:error instanceof Error?error.message:"Could not update event."};}
}
export async function deleteEventAction(eventId: string) {
  let deleteStage = "starting";
  try {
    deleteStage = "owner authentication";
    const { supabase, user } = await requireOwner();

    if (!/^[0-9a-f-]{36}$/i.test(eventId)) {
      throw new Error("Invalid event.");
    }

    deleteStage = "event lookup";
    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("id,owner_id,face_indexing_authorized")
      .eq("id", eventId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (eventError || !event) {
      throw new Error("Event not found.");
    }

    deleteStage = "photo lookup";
    const { data: photos, error: photosError } = await supabase
      .from("photos")
      .select(
        "id,owner_id,object_path,original_cleanup_path,branded_object_path,face_index_status"
      )
      .eq("event_id", eventId)
      .eq("owner_id", user.id);

    if (photosError) throw photosError;

    if ((photos ?? []).some((photo) => photo.face_index_status === "queued")) {
      throw new Error(
        "Wait for queued face-index jobs to finish before deleting this event."
      );
    }

    deleteStage = "face record count";
    // Owner authentication and event ownership were verified above.
    // Use the server-only admin client because photo_faces is not
    // directly readable through the owner's normal RLS permissions.
    const admin = createAdminClient();

    const { count: faceCount, error: countError } = await admin
      .from("photo_faces")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId);

    if (countError) throw countError;

    // Indexed faces require AWS cleanup. If no face records exist,
    // deletion can proceed without AWS credentials.
    if (faceCount && !faceSearchConfigured()) {
      throw new Error(
        "This event contains indexed face records. Reconnect AWS Rekognition before deleting it."
      );
    }

    if (faceSearchConfigured()) {
      await deleteEventFaceCollection(eventId);
    }

    deleteStage = "storage path validation";
    const prefix = `${user.id}/${eventId}/`;
    const storagePaths: string[] = [];

    for (const photo of photos ?? []) {
      for (const originalPath of [photo.object_path, photo.original_cleanup_path]) {
        if (!originalPath) continue;
        if (!originalPath.startsWith(prefix) || originalPath.includes("..")) {
          throw new Error("An original photo has an invalid storage path. Event deletion was stopped.");
        }
        if (!storagePaths.includes(originalPath)) storagePaths.push(originalPath);
      }

      if (photo.branded_object_path) {
        const brandedPrefix = `${prefix}branded/`;
        const brandedPath = photo.branded_object_path;
        const filename = brandedPath.startsWith(brandedPrefix)
          ? brandedPath.slice(brandedPrefix.length)
          : "";

        if (
          !filename ||
          filename.includes("/") ||
          filename.includes("..") ||
          !/^[a-zA-Z0-9_-]+\.webp$/i.test(filename)
        ) {
          throw new Error(
            "A branded photo has an invalid storage path. Event deletion was stopped."
          );
        }

        storagePaths.push(brandedPath);
      }
    }

    deleteStage = "storage deletion";
    if (storagePaths.length) {
      const { error: storageError } = await supabase.storage
        .from("event-media")
        .remove([...new Set(storagePaths)]);

      if (storageError) throw storageError;
    }

    deleteStage = "database event deletion";
    const { error: deleteError } = await supabase
      .from("events")
      .delete()
      .eq("id", eventId)
      .eq("owner_id", user.id);

    if (deleteError) throw deleteError;

    revalidatePath("/studio/events");
    revalidatePath("/my-library");

    return { ok: true };
  } catch (error) {
    console.error("[deleteEventAction] Failed at:", deleteStage);
    console.error("[deleteEventAction] Error details:", JSON.stringify(error, Object.getOwnPropertyNames(error ?? {})));
    return {
      ok: false,
      error: `Deletion failed during: ${deleteStage}. Check server logs.`,
    };
  }
}
export async function createClientAction(formData:FormData){const {supabase,user}=await requireOwner();const parsed=clientSchema.safeParse({full_name:formData.get("full_name"),email:formData.get("email"),phone:formData.get("phone"),notes:formData.get("notes")});if(!parsed.success)throw new Error(parsed.error.issues[0]?.message||"Invalid client details.");const v=parsed.data;const {error}=await supabase.from("clients").insert({owner_id:user.id,full_name:v.full_name,email:v.email||null,phone:v.phone||null,notes:v.notes||null});if(error)throw new Error(error.message);revalidatePath("/studio/clients");}

export async function createClientInvitationAction(formData: FormData) {
  const { supabase, user } = await requireOwner();
  const admin = createAdminClient();

  const clientId = String(formData.get("client_id") || "").trim();
  const eventId = String(formData.get("event_id") || "").trim();

  if (!clientId || !eventId) {
    throw new Error("Select a client and an event.");
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_SITE_URL is not configured.");
  }

  let origin: URL;

  try {
    origin = new URL(baseUrl);
  } catch {
    throw new Error("Invalid site URL configuration.");
  }

  if (
    origin.protocol !== "https:" &&
    origin.hostname !== "localhost"
  ) {
    throw new Error("The client portal requires a secure HTTPS URL.");
  }

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("id, full_name, email, client_user_id")
    .eq("id", clientId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (clientError || !client) {
    throw new Error("Client not found.");
  }

  if (!client.email) {
    throw new Error("Add an email address to this client before inviting them.");
  }

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id, title, slug")
    .eq("id", eventId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (eventError || !event) {
    throw new Error("Event not found.");
  }

  const { data: existingAccess, error: accessError } = await supabase
    .from("client_event_access")
    .select("id")
    .eq("owner_id", user.id)
    .eq("client_id", clientId)
    .eq("event_id", eventId)
    .is("revoked_at", null)
    .maybeSingle();

  if (accessError) throw accessError;

  // Existing active access is valid: allow the owner to re-share the
  // same gallery URL without creating or changing invitation records.
  if (existingAccess) {
    const invitationUrl = new URL(
      `/g/${event.slug}`,
      origin.origin
    ).toString();

    revalidatePath("/studio/clients");

    return {
      ok: true,
      invitationUrl,
      alreadyHasAccess: true,
    };
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");



  const { data: invitation, error: invitationError } = await admin
    .from("client_invitations")
    .insert({
      owner_id: user.id,
      client_id: clientId,
      event_id: eventId,
      invited_email: client.email.trim().toLowerCase(),
      token_hash: tokenHash,
      expires_at: null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (invitationError) throw invitationError;

  // Invalidate older, unaccepted invitations for this same event.
  const { error: revokeError } = await admin
    .from("client_invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("owner_id", user.id)
    .eq("client_id", clientId)
    .eq("event_id", eventId)
    .neq("id", invitation.id)
    .is("accepted_at", null)
    .is("revoked_at", null);

  if (revokeError) {
    await admin
      .from("client_invitations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", invitation.id);

    throw revokeError;
  }

  const invitationUrl = new URL(
    `/g/${event.slug}`,
    origin.origin
  ).toString();

  revalidatePath("/studio/clients");

  return {
    ok: true,
    invitationUrl,
  };
}
export async function createInvoiceAction(formData:FormData){const {supabase,user}=await requireOwner();const clientId=String(formData.get("client_id")||"");const invoiceNo=String(formData.get("invoice_no")||"").trim();const qty=Number(formData.get("quantity"));const price=Number(formData.get("unit_price"));const tax=Number(formData.get("tax")||0);if(!clientId||!invoiceNo||!Number.isFinite(qty)||qty<=0||!Number.isFinite(price)||price<0||!Number.isFinite(tax)||tax<0)throw new Error("Check invoice fields.");const amount=qty*price;const total=amount+tax;const {data:invoice,error}=await supabase.from("invoices").insert({owner_id:user.id,client_id:clientId,invoice_no:invoiceNo,issue_date:String(formData.get("issue_date")),due_date:String(formData.get("due_date")||"")||null,status:"sent",subtotal:amount,tax,total,currency:"INR",notes:String(formData.get("notes")||"")}).select("id").single();if(error)throw new Error(error.message);const {error:itemError}=await supabase.from("invoice_items").insert({invoice_id:invoice.id,description:String(formData.get("description")||"Photography services"),quantity:qty,unit_price:price,amount});if(itemError)throw new Error(itemError.message);revalidatePath("/studio/invoices");}
export async function markInvoicePaidAction(formData:FormData){const {supabase}=await requireOwner();const id=String(formData.get("invoice_id")||"");const {error}=await supabase.from("invoices").update({status:"paid",paid_at:new Date().toISOString()}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/studio/invoices");}
export async function createTaskAction(formData:FormData){const {supabase,user}=await requireOwner();const title=String(formData.get("title")||"").trim();const due=String(formData.get("due_at")||"");if(title.length<2)throw new Error("Task title is required.");const {error}=await supabase.from("tasks").insert({owner_id:user.id,title,due_at:due||null});if(error)throw new Error(error.message);revalidatePath("/studio/tasks");}
export async function toggleTaskAction(formData:FormData){const {supabase}=await requireOwner();const id=String(formData.get("task_id")||"");const completed=String(formData.get("completed"))==="true";const {error}=await supabase.from("tasks").update({completed}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/studio/tasks");}
export async function updateInquiryStatusAction(formData:FormData){const {supabase}=await requireOwner();const id=String(formData.get("inquiry_id")||"");const status=String(formData.get("status")||"");if(!["new","contacted","booked","closed"].includes(status))throw new Error("Invalid enquiry status.");const {error}=await supabase.from("inquiries").update({status}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/studio/enquiries");}
export async function updateSettingsAction(formData:FormData){const {supabase,user}=await requireOwner();const values={owner_id:user.id,brand_name:String(formData.get("brand_name")||"Mahamaya Gallery").slice(0,100),tagline:String(formData.get("tagline")||"").slice(0,160),contact_email:String(formData.get("contact_email")||"").slice(0,200),phone:String(formData.get("phone")||"").slice(0,40)};const {error}=await supabase.from("site_settings").upsert(values,{onConflict:"owner_id"});if(error)throw new Error(error.message);revalidatePath("/studio/settings");}
export async function submitInquiryAction(formData:FormData){const parsed=inquirySchema.safeParse({name:formData.get("name"),email:formData.get("email"),phone:formData.get("phone"),event_type:formData.get("event_type"),event_date:formData.get("event_date"),message:formData.get("message")});if(!parsed.success)throw new Error("Please check the enquiry details.");const supabase=await createClient();const v=parsed.data;const {error}=await supabase.from("inquiries").insert({name:v.name,email:v.email,phone:v.phone||null,event_type:v.event_type||null,event_date:v.event_date||null,message:v.message||null,status:"new"});if(error)throw new Error(error.message);redirect("/contact?sent=1");}

export async function deletePhotoAction(input: {
  photoId: string;
  eventId: string;
  objectPath: string;
}) {
  try {
    const { supabase, user } = await requireOwner();

    if (
      !/^[0-9a-f-]{36}$/i.test(input.eventId) ||
      !/^[0-9a-f-]{36}$/i.test(input.photoId)
    ) {
      return { ok: false, error: "Invalid photo or event." };
    }

    const prefix = `${user.id}/${input.eventId}/`;

    const { data: photo, error: photoError } = await supabase
      .from("photos")
      .select(
        "id,owner_id,object_path,original_cleanup_path,branded_object_path,face_index_status"
      )
      .eq("id", input.photoId)
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (photoError || !photo || photo.owner_id !== user.id) {
      return { ok: false, error: "Media not found or access denied." };
    }

    if (photo.face_index_status === "queued") {
      return {
        ok: false,
        error: "Wait for this photo's face-index job to finish before deleting it.",
      };
    }

    const storagePaths: string[] = [];
    for (const originalPath of [photo.object_path, photo.original_cleanup_path]) {
      if (!originalPath) continue;
      if (!originalPath.startsWith(prefix) || originalPath.includes("..")) {
        return { ok: false, error: "Invalid original media path." };
      }
      if (!storagePaths.includes(originalPath)) storagePaths.push(originalPath);
    }

    if (photo.branded_object_path) {
      const brandedPrefix = `${prefix}branded/`;
      const brandedPath = photo.branded_object_path;
      const filename = brandedPath.startsWith(brandedPrefix)
        ? brandedPath.slice(brandedPrefix.length)
        : "";

      if (
        !filename ||
        filename.includes("/") ||
        filename.includes("..") ||
        !/^[a-zA-Z0-9_-]+\.webp$/i.test(filename)
      ) {
        return {
          ok: false,
          error: "Invalid branded photo path. Deletion was stopped.",
        };
      }

      storagePaths.push(brandedPath);
    }

    await deletePhotoFaceRecords(input.eventId, input.photoId);

    const { error: storageError } = await supabase.storage
      .from("event-media")
      .remove([...new Set(storagePaths)]);

    if (storageError) throw storageError;

    const { error: deleteError } = await supabase
      .from("photos")
      .delete()
      .eq("id", input.photoId)
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id);

    if (deleteError) throw deleteError;

    revalidatePath(`/studio/events/${input.eventId}`);
    revalidatePath(`/my-library/${input.eventId}`);

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not delete media.",
    };
  }
}
export async function createRazorpayPaymentLinkAction(formData:FormData){
 const {supabase}=await requireOwner();const invoiceId=String(formData.get("invoice_id")||"");const key=process.env.RAZORPAY_KEY_ID;const secret=process.env.RAZORPAY_KEY_SECRET;if(!key||!secret)throw new Error("Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET first.");
 const {data:invoice,error}=await supabase.from("invoices").select("id,invoice_no,total,currency,client:clients(full_name,email,phone)").eq("id",invoiceId).maybeSingle();if(error||!invoice)throw new Error("Invoice not found.");const client=Array.isArray(invoice.client)?invoice.client[0]:invoice.client;const amount=Math.round(Number(invoice.total)*100);if(amount<100)throw new Error("Invoice amount must be at least ₹1.");
 const auth=Buffer.from(`${key}:${secret}`).toString("base64");const response=await fetch("https://api.razorpay.com/v1/payment_links",{method:"POST",headers:{Authorization:`Basic ${auth}`,"Content-Type":"application/json"},body:JSON.stringify({amount,currency:"INR",accept_partial:false,description:`Mahamaya Gallery invoice ${invoice.invoice_no}`,reference_id:invoice.invoice_no,customer:{name:client?.full_name,email:client?.email||undefined,contact:client?.phone||undefined},notify:{sms:false,email:Boolean(client?.email)},reminder_enable:true,notes:{invoice_id:invoice.id}}),cache:"no-store"});const data=await response.json() as {short_url?:string;error?:{description?:string}};if(!response.ok||!data.short_url)throw new Error(data.error?.description||"Razorpay could not create the payment link.");const {error:updateError}=await supabase.from("invoices").update({payment_url:data.short_url,status:"sent"}).eq("id",invoice.id);if(updateError)throw new Error(updateError.message);revalidatePath("/studio/invoices");
}


export async function updateEventDetailsAction(formData:FormData){
 const {supabase}=await requireOwner();const id=String(formData.get("event_id")||"");const title=String(formData.get("title")||"").trim();const venue=String(formData.get("venue")||"").trim();const description=String(formData.get("description")||"").trim();const date=String(formData.get("event_date")||"");if(title.length<2||title.length>100)throw new Error("Event title must be 2–100 characters.");const {error}=await supabase.from("events").update({title,venue:venue||null,description:description||null,event_date:date||null}).eq("id",id);if(error)throw new Error(error.message);revalidatePath(`/studio/events/${id}`);revalidatePath("/");
}
export async function resetEventPasscodeAction(formData:FormData){
 const {supabase}=await requireOwner();const id=String(formData.get("event_id")||"");const passcode=String(formData.get("guest_passcode")||"");if(passcode.length<4||passcode.length>32)throw new Error("Passcode must be 4–32 characters.");const hash=await bcrypt.hash(passcode,12);const {error}=await supabase.from("events").update({guest_passcode_hash:hash}).eq("id",id);if(error)throw new Error(error.message);revalidatePath(`/studio/events/${id}`);
}

export async function retryOriginalPhotoCleanupAction(input: { eventId: string }) {
  try {
    const { supabase, user } = await requireOwner();
    const admin = createAdminClient();

    const { data: photos, error } = await admin.from("photos")
      .select("id,original_cleanup_path,branded_object_path,face_index_status")
      .eq("event_id", input.eventId)
      .eq("owner_id", user.id)
      .not("original_cleanup_path", "is", "null")
      .in("face_index_status", ["indexed", "no_faces"]);

    if (error) throw error;

    let deleted = 0;
    for (const photo of photos ?? []) {
      const path = photo.original_cleanup_path;
      if (!path || !photo.branded_object_path) continue;

      const prefix = `${user.id}/${input.eventId}/`;
      if (!path.startsWith(prefix) || path.includes("..")) continue;

      const { error: removeError } = await admin.storage
        .from("event-media").remove([path]);

      if (removeError) continue;

      const { error: updateError } = await admin.from("photos")
        .update({
          original_cleanup_path: null,
          original_deleted_at: new Date().toISOString()
        })
        .eq("id", photo.id)
        .eq("event_id", input.eventId);

      if (!updateError) deleted++;
    }

    revalidatePath(`/studio/events/${input.eventId}`);
    return { ok: true, deleted };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Original cleanup retry failed."
    };
  }
}
