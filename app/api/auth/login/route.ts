
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const form = await request.formData();

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const expected = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!baseUrl) {
    console.error("Login failed: NEXT_PUBLIC_SITE_URL is missing.");
    return new NextResponse("Login configuration is incomplete.", {
      status: 500,
    });
  }

  const loginUrl = new URL("/login", baseUrl);

  if (!email || !password || !expected || email !== expected) {
    loginUrl.searchParams.set("error", "not-owner");
    return NextResponse.redirect(loginUrl, 303);
  }

  try {
    const supabase = await createClient();

    const { error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (signInError) {
      console.error("Supabase authentication failed:", signInError.message);
      loginUrl.searchParams.set("error", "invalid");
      return NextResponse.redirect(loginUrl, 303);
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      await supabase.auth.signOut();
      loginUrl.searchParams.set("error", "invalid");
      return NextResponse.redirect(loginUrl, 303);
    }

    // Verify ownership using the existing SECURITY DEFINER RPC.
    const { data: isOwner, error: ownerError } =
      await supabase.rpc("is_owner");

    if (ownerError || !isOwner) {
      console.error(
        "Owner verification failed:",
        ownerError?.message ?? "User is not an owner."
      );

      await supabase.auth.signOut();
      loginUrl.searchParams.set("error", "not-owner");
      return NextResponse.redirect(loginUrl, 303);
    }

    return NextResponse.redirect(new URL("/studio", baseUrl), 303);
  } catch (error) {
    console.error("Owner login error:", error);
    loginUrl.searchParams.set("error", "invalid");
    return NextResponse.redirect(loginUrl, 303);
  }
}
