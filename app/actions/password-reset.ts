"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requestOwnerPasswordResetAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const expected = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!email || !expected || email !== expected) {
    redirect("/forgot-password?sent=1");
  }
  const supabase = await createClient();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!baseUrl) throw new Error("NEXT_PUBLIC_SITE_URL must be configured before password recovery is enabled.");
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: new URL("/auth/callback?next=/update-password", baseUrl).toString(),
  });
  redirect("/forgot-password?sent=1");
}

export async function logoutAfterPasswordResetAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
