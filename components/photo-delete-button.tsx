"use client";
import { useState } from "react";
import { deletePhotoAction } from "@/app/actions";
export function PhotoDeleteButton({photoId,eventId,objectPath}:{photoId:string;eventId:string;objectPath:string}) {
 const [busy,setBusy]=useState(false);
 async function remove(){if(!confirm("Delete this media file? This cannot be undone."))return;setBusy(true);const result=await deletePhotoAction({photoId,eventId,objectPath});if(!result.ok){alert(result.error);setBusy(false);return;}window.location.reload();}
 return <button className="danger-link compact-danger" type="button" disabled={busy} onClick={()=>void remove()}>{busy?"Removing…":"Remove"}</button>;
}
