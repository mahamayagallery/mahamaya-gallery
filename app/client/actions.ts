"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";

function getSafeInvitePath(token: string) {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    throw new Error("Invalid invitation link.");
  }
  return `/invite/${token}`;
}

function getSafeNextPath(value: string) {
  if (value === "/my-library") return value;
  if (/^\/g\/[a-z0-9-]+(?:\?page=[1-9][0-9]*)?$/.test(value)) return value;
  return "/my-library";
}

async function getSiteOrigin() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!siteUrl) throw new Error("Site URL is not configured.");

  let origin: URL;
  try {
    origin = new URL(siteUrl);
  } catch {
    throw new Error("Site URL configuration is invalid.");
  }

  if (
    (origin.protocol !== "https:" && origin.hostname !== "localhost") ||
    origin.username ||
    origin.password
  ) {
    throw new Error("A valid secure site URL is required.");
  }
  return origin;
}

export async function clientRegisterAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const token = String(formData.get("token") || "").trim();
  const requestedNext = getSafeNextPath(String(formData.get("next") || ""));

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }
  if (password.length < 8) {
    throw new Error("Password must contain at least 8 characters.");
  }

  if (token) {
    getSafeInvitePath(token);
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const admin = createAdminClient();

    const { data: invitation, error } = await admin
      .from("client_invitations")
      .select("invited_email,expires_at,accepted_at,revoked_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (
      error ||
      !invitation ||
      invitation.revoked_at ||
      invitation.accepted_at ||
      new Date(invitation.expires_at).getTime() <= Date.now()
    ) {
      throw new Error("This invitation is invalid, expired, or already used.");
    }

    if (email !== invitation.invited_email.trim().toLowerCase()) {
      throw new Error("Use the email address this invitation was sent to.");
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  // Supabase may return an obfuscated success for an existing email.
  // If no new identity was created, direct the user to sign in.
  if (!data.user?.identities?.length) {
    const query = new URLSearchParams({
      next: token ? getSafeInvitePath(token) : requestedNext,
      email,
      account: "exists",
    });

    redirect(`/client/login?${query.toString()}`);
  }

  const query = new URLSearchParams({
    email,
    next: token ? getSafeInvitePath(token) : requestedNext,
    ...(token ? { token } : {}),
  });

  redirect(`/client/verify?${query.toString()}`);
}

export async function clientLoginAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const token = String(formData.get("token") || "").trim();
  const next = getSafeNextPath(String(formData.get("next") || ""));

  if (!email || !password) {
    throw new Error("Enter your email and password.");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) throw new Error("Invalid email or password.");

  if (token) redirect(getSafeInvitePath(token));
  redirect(next);
}

export async function acceptClientInvitationAction(formData: FormData) {
  const token = String(formData.get("token") || "");
  getSafeInvitePath(token);

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email_confirmed_at) {
    redirect(`/client/login?token=${encodeURIComponent(token)}`);
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { error } = await supabase.rpc("accept_client_invitation", {
    p_token_hash: tokenHash,
  });

  if (error) throw new Error(error.message);
  redirect("/my-library");
}
