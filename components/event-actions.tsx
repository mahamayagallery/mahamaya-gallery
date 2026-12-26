"use client";
import { useState } from "react";
import { deleteEventAction, updateEventStatusAction } from "@/app/actions";
export function EventActions({eventId,status}:{eventId:string;status:string}) {
 const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
 async function setStatus(next:"draft"|"published"|"archived") { setBusy(true); setMessage(""); const result=await updateEventStatusAction(eventId,next); setMessage(result.ok?`Event ${next}.`:result.error); setBusy(false); if(result.ok) window.location.reload(); }
 async function remove() { if(!confirm("Delete this event and its media records? This cannot be undone.")) return; setBusy(true); const result=await deleteEventAction(eventId); if(!result.ok){setMessage(result.error);setBusy(false);}else window.location.href="/studio/events"; }
 return <div className="event-actions"><div className="button-row">{status!=="published"&&<button className="button button-gold" disabled={busy} onClick={()=>void setStatus("published")}>Publish gallery</button>}{status!=="draft"&&<button className="button button-quiet" disabled={busy} onClick={()=>void setStatus("draft")}>Set to draft</button>}{status!=="archived"&&<button className="button button-quiet" disabled={busy} onClick={()=>void setStatus("archived")}>Archive</button>}</div><button className="danger-link" disabled={busy} onClick={()=>void remove()}>Delete event</button>{message&&<p className="hint">{message}</p>}</div>;
}
