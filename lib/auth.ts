
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireOwner() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) redirect("/login");

  const expected = process.env.OWNER_EMAIL?.trim().toLowerCase();

  if (!expected || user.email?.trim().toLowerCase() !== expected) {
    await supabase.auth.signOut();
    redirect("/login?error=not-owner");
  }

  const { data: isOwner, error: ownerError } =
    await supabase.rpc("is_owner");

  if (ownerError || !isOwner) {
    throw new Error(
      "Owner account is not bootstrapped. Follow supabase/OWNER_SETUP.md."
    );
  }

  return { supabase, user };
}

export async function getCurrentOwner() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const expected = process.env.OWNER_EMAIL?.trim().toLowerCase();

  if (!user || !expected || user.email?.trim().toLowerCase() !== expected) {
    return null;
  }

  const { data: isOwner, error } = await supabase.rpc("is_owner");

  if (error || !isOwner) return null;

  return { supabase, user };
}

export async function getApiOwner() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const expected = process.env.OWNER_EMAIL?.trim().toLowerCase();

    if (!expected || user.email?.trim().toLowerCase() !== expected) {
      return null;
    }

    const { data: isOwner, error: ownerError } =
      await supabase.rpc("is_owner");

    if (ownerError || !isOwner) return null;

    return { supabase, user };
  } catch {
    return null;
  }
}
