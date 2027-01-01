import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const expected = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  const destination = new URL(
    "/forgot-password?sent=1",
    baseUrl || request.url
  );

  if (!email || !expected || email !== expected || !baseUrl) {
    console.error("Password reset skipped: owner email mismatch or missing configuration.");
    return NextResponse.redirect(destination, 303);
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: new URL(
        "/auth/callback?next=/update-password",
        baseUrl
      ).toString(),
    });

    if (error) {
      console.error("Supabase password reset error:", error.message);
    } else {
      console.log("Password recovery request accepted by Supabase.");
    }
  } catch (error) {
    console.error("Password reset route error:", error);
  }

  return NextResponse.redirect(destination, 303);
}
