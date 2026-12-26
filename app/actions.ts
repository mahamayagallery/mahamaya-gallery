"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";
import { clientSchema, eventSchema, inquirySchema } from "@/lib/validation";
import { mediaKind, slugify } from "@/lib/format";
import { deleteEventFaceCollection, deletePhotoFaceRecords, enqueuePhotoForFaceIndex, faceSearchConfigured } from "@/lib/face-recognition";

export async function loginAction(formData:FormData) {
 const email=String(formData.get("email")||"").trim().toLowerCase();const password=String(formData.get("password")||"");
 const expected=process.env.OWNER_EMAIL?.trim().toLowerCase();if(!expected||email!==expected)redirect("/login?error=not-owner");
 const supabase=await createClient();const {error}=await supabase.auth.signInWithPassword({email,password});if(error)redirect("/login?error=invalid");
 const {data:{user}}=await supabase.auth.getUser();const {data:owner}=await supabase.from("app_owner").select("id").eq("id",user?.id??"").maybeSingle();if(!owner){await supabase.auth.signOut();throw new Error("Owner record is not configured. Follow supabase/OWNER_SETUP.md.");}redirect("/studio");
}
export async function logoutAction(){const supabase=await createClient();await supabase.auth.signOut();redirect("/login");}

export async function createEventAction(formData:FormData){
 const {supabase,user}=await requireOwner();const parsed=eventSchema.safeParse({title:formData.get("title"),description:formData.get("description"),event_date:formData.get("event_date"),venue:formData.get("venue"),guest_passcode:formData.get("guest_passcode")});if(!parsed.success)throw new Error(parsed.error.issues[0]?.message||"Invalid event details.");
 const value=parsed.data;const slug=`${slugify(value.title)}-${crypto.randomUUID().slice(0,6)}`;const hash=await bcrypt.hash(value.guest_passcode,12);
 const {data,error}=await supabase.from("events").insert({owner_id:user.id,title:value.title,description:value.description||null,event_date:value.event_date||null,venue:value.venue||null,slug,guest_passcode_hash:hash,status:"draft"}).select("id").single();if(error)throw new Error(error.message);redirect(`/studio/events/${data.id}`);
}
export async function savePhotoMetadataAction(input:{eventId:string;objectPath:string;fileName:string;mimeType:string;sizeBytes:number}) {
 try{const {supabase,user}=await requireOwner();if(!input.objectPath.startsWith(`${user.id}/${input.eventId}/`))return {ok:false,error:"Invalid upload path."};const {data:event}=await supabase.from("events").select("id,face_indexing_authorized").eq("id",input.eventId).maybeSingle();if(!event)return {ok:false,error:"Event not found."};const type=mediaKind(input.mimeType);const {data:photo,error}=await supabase.from("photos").insert({owner_id:user.id,event_id:input.eventId,object_path:input.objectPath,file_name:input.fileName,mime_type:input.mimeType,size_bytes:input.sizeBytes,media_type:type,face_index_status:type==="image"?"pending":"not_applicable"}).select("id").single();if(error)return {ok:false,error:error.message};if(type==="image" && event.face_indexing_authorized){try{await enqueuePhotoForFaceIndex({eventId:input.eventId,photoId:photo.id,objectPath:input.objectPath});}catch(indexError){await supabase.from("photos").update({face_index_status:"failed",face_index_error:indexError instanceof Error?indexError.message.slice(0,500):"Face indexing could not be queued."}).eq("id",photo.id);}}revalidatePath(`/studio/events/${input.eventId}`);return {ok:true};}catch(error){return {ok:false,error:error instanceof Error?error.message:"Could not save photo record."};}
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
export async function deleteEventAction(eventId:string){
 try{const {supabase}=await requireOwner();const {data:event}=await supabase.from("events").select("id,face_indexing_authorized").eq("id",eventId).maybeSingle();if(!event)throw new Error("Event not found.");if(event.face_indexing_authorized&&!faceSearchConfigured())throw new Error("Reconnect AWS Rekognition before deleting this event, so its cloud face collection can be removed safely.");const {data:photos}=await supabase.from("photos").select("id,object_path,face_index_status").eq("event_id",eventId);if((photos??[]).some(p=>p.face_index_status==="queued"))throw new Error("Wait for queued face-index jobs to finish before deleting this event.");const {count:faceCount,error:countError}=await supabase.from("photo_faces").select("id",{count:"exact",head:true}).eq("event_id",eventId);if(countError)throw countError;if(faceCount&&!faceSearchConfigured())throw new Error("Configure AWS Rekognition before deleting this event's provider-side face records.");if(faceCount||faceSearchConfigured())await deleteEventFaceCollection(eventId);if(photos?.length){const {error:storageError}=await supabase.storage.from("event-media").remove(photos.map(p=>p.object_path));if(storageError)throw storageError;}const {error}=await supabase.from("events").delete().eq("id",eventId);if(error)throw error;revalidatePath("/studio/events");return {ok:true};}catch(error){return {ok:false,error:error instanceof Error?error.message:"Could not delete event."};}
}
export async function createClientAction(formData:FormData){const {supabase,user}=await requireOwner();const parsed=clientSchema.safeParse({full_name:formData.get("full_name"),email:formData.get("email"),phone:formData.get("phone"),notes:formData.get("notes")});if(!parsed.success)throw new Error(parsed.error.issues[0]?.message||"Invalid client details.");const v=parsed.data;const {error}=await supabase.from("clients").insert({owner_id:user.id,full_name:v.full_name,email:v.email||null,phone:v.phone||null,notes:v.notes||null});if(error)throw new Error(error.message);revalidatePath("/studio/clients");}
export async function createInvoiceAction(formData:FormData){const {supabase,user}=await requireOwner();const clientId=String(formData.get("client_id")||"");const invoiceNo=String(formData.get("invoice_no")||"").trim();const qty=Number(formData.get("quantity"));const price=Number(formData.get("unit_price"));const tax=Number(formData.get("tax")||0);if(!clientId||!invoiceNo||!Number.isFinite(qty)||qty<=0||!Number.isFinite(price)||price<0||!Number.isFinite(tax)||tax<0)throw new Error("Check invoice fields.");const amount=qty*price;const total=amount+tax;const {data:invoice,error}=await supabase.from("invoices").insert({owner_id:user.id,client_id:clientId,invoice_no:invoiceNo,issue_date:String(formData.get("issue_date")),due_date:String(formData.get("due_date")||"")||null,status:"sent",subtotal:amount,tax,total,currency:"INR",notes:String(formData.get("notes")||"")}).select("id").single();if(error)throw new Error(error.message);const {error:itemError}=await supabase.from("invoice_items").insert({invoice_id:invoice.id,description:String(formData.get("description")||"Photography services"),quantity:qty,unit_price:price,amount});if(itemError)throw new Error(itemError.message);revalidatePath("/studio/invoices");}
export async function markInvoicePaidAction(formData:FormData){const {supabase}=await requireOwner();const id=String(formData.get("invoice_id")||"");const {error}=await supabase.from("invoices").update({status:"paid",paid_at:new Date().toISOString()}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/studio/invoices");}
export async function createTaskAction(formData:FormData){const {supabase,user}=await requireOwner();const title=String(formData.get("title")||"").trim();const due=String(formData.get("due_at")||"");if(title.length<2)throw new Error("Task title is required.");const {error}=await supabase.from("tasks").insert({owner_id:user.id,title,due_at:due||null});if(error)throw new Error(error.message);revalidatePath("/studio/tasks");}
export async function toggleTaskAction(formData:FormData){const {supabase}=await requireOwner();const id=String(formData.get("task_id")||"");const completed=String(formData.get("completed"))==="true";const {error}=await supabase.from("tasks").update({completed}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/studio/tasks");}
export async function updateInquiryStatusAction(formData:FormData){const {supabase}=await requireOwner();const id=String(formData.get("inquiry_id")||"");const status=String(formData.get("status")||"");if(!["new","contacted","booked","closed"].includes(status))throw new Error("Invalid enquiry status.");const {error}=await supabase.from("inquiries").update({status}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/studio/enquiries");}
export async function updateSettingsAction(formData:FormData){const {supabase,user}=await requireOwner();const values={owner_id:user.id,brand_name:String(formData.get("brand_name")||"Mahamaya Gallery").slice(0,100),tagline:String(formData.get("tagline")||"").slice(0,160),contact_email:String(formData.get("contact_email")||"").slice(0,200),phone:String(formData.get("phone")||"").slice(0,40)};const {error}=await supabase.from("site_settings").upsert(values,{onConflict:"owner_id"});if(error)throw new Error(error.message);revalidatePath("/studio/settings");}
export async function submitInquiryAction(formData:FormData){const parsed=inquirySchema.safeParse({name:formData.get("name"),email:formData.get("email"),phone:formData.get("phone"),event_type:formData.get("event_type"),event_date:formData.get("event_date"),message:formData.get("message")});if(!parsed.success)throw new Error("Please check the enquiry details.");const supabase=await createClient();const v=parsed.data;const {error}=await supabase.from("inquiries").insert({name:v.name,email:v.email,phone:v.phone||null,event_type:v.event_type||null,event_date:v.event_date||null,message:v.message||null,status:"new"});if(error)throw new Error(error.message);redirect("/contact?sent=1");}

export async function deletePhotoAction(input:{photoId:string;eventId:string;objectPath:string}){
 try{const {supabase,user}=await requireOwner();if(!input.objectPath.startsWith(`${user.id}/${input.eventId}/`))return {ok:false,error:"Invalid media path."};const {data:photo}=await supabase.from("photos").select("id,object_path,face_index_status").eq("id",input.photoId).eq("event_id",input.eventId).maybeSingle();if(!photo)return {ok:false,error:"Media not found."};if(photo.face_index_status==="queued")return {ok:false,error:"Wait for this photo's face-index job to finish before deleting it."};await deletePhotoFaceRecords(input.eventId,input.photoId);const {error:storageError}=await supabase.storage.from("event-media").remove([photo.object_path]);if(storageError)throw storageError;const {error}=await supabase.from("photos").delete().eq("id",input.photoId);if(error)throw error;revalidatePath(`/studio/events/${input.eventId}`);return {ok:true};}catch(error){return {ok:false,error:error instanceof Error?error.message:"Could not delete media."};}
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
