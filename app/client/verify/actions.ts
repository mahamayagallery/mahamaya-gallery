"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string) {
  if (value === "/my-library") return value;

  if (/^\/g\/[a-z0-9-]+(?:\?page=[1-9][0-9]*)?$/.test(value)) {
    return value;
  }

  if (/^\/invite\/[a-f0-9]{64}$/i.test(value)) {
    return value;
  }

  return "/my-library";
}

export async function verifyClientOtpAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const code = String(formData.get("code") || "").trim();
  const next = safeNextPath(String(formData.get("next") || ""));
  const token = String(formData.get("token") || "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Invalid email address.");
  }

  if (!/^\d{8}$/.test(code)) {
    throw new Error("Enter the eight-digit verification code.");
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: "signup",
  });

  if (error) {
    throw new Error("Invalid or expired verification code. Please try again.");
  }

  if (token) {
    redirect(`/invite/${encodeURIComponent(token)}`);
  }

  redirect(next);
}
