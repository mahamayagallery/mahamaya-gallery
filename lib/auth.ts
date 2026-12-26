import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireOwner() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const expected = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!expected || user.email?.toLowerCase() !== expected) {
    await supabase.auth.signOut();
    redirect("/login?error=not-owner");
  }
  const { data: owner, error: ownerError } = await supabase.from("app_owner").select("id").eq("id", user.id).maybeSingle();
  if (ownerError || !owner) throw new Error("Owner account is not bootstrapped. Follow supabase/OWNER_SETUP.md.");
  return { supabase, user };
}

export async function getCurrentOwner() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !process.env.OWNER_EMAIL || user.email?.toLowerCase() !== process.env.OWNER_EMAIL.toLowerCase()) return null;
  return { supabase, user };
}
