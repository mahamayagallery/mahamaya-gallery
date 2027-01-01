
import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireClient() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/client/login");
  }

  const email = user.email?.trim().toLowerCase();

  if (!email || !user.email_confirmed_at) {
    redirect("/client/login?error=verify-email");
  }

  return {
    supabase,
    user,
    email,
  };
}
