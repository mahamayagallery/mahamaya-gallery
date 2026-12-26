"use client";
import { useState, type FormEvent } from "react";
export function GuestAccessForm({slug}:{slug:string}) {
 const [code,setCode]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");try{const res=await fetch("/api/guest/access",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({slug,passcode:code})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not unlock this gallery.");window.location.reload();}catch(err){setError(err instanceof Error?err.message:"Please try again.");}finally{setBusy(false);}}
 return <form onSubmit={submit} className="form-stack guest-form"><label>Guest passcode<input value={code} onChange={e=>setCode(e.target.value)} autoComplete="one-time-code" required minLength={4} placeholder="Enter passcode"/></label><button className="button button-gold" disabled={busy}>{busy?"Checking…":"Unlock gallery"}</button>{error&&<p className="alert">{error}</p>}</form>;
}
