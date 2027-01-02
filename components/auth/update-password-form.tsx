"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export function UpdatePasswordForm({destination="/login"}:{destination?:string}) {
  const router = useRouter();
  const [password,setPassword] = useState("");
  const [confirm,setConfirm] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    if (password.length < 10) return setMessage("Use at least 10 characters.");
    if (password !== confirm) return setMessage("The passwords do not match.");
    setBusy(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const {error} = await supabase.auth.updateUser({password});
      if (error) throw error;
      setMessage("Password updated. Redirecting to sign in…");
      await supabase.auth.signOut();
      window.setTimeout(()=>router.replace(destination),900);
    } catch(error) {
      setMessage(error instanceof Error ? error.message : "The recovery link may have expired. Request a new one.");
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="form-stack">
      <label>New password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={10} autoComplete="new-password" required/></label>
      <label>Confirm password<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={10} autoComplete="new-password" required/></label>
      <button className="button button-gold" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
      {message && <p className="hint" role="status">{message}</p>}
    </form>
  );
}
