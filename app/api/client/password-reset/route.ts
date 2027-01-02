import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function safeNext(value: string) {
  if (value === "/my-library") return value;
  if (/^\/g\/[a-z0-9-]+(?:\?page=[1-9][0-9]*)?$/.test(value)) return value;
  return "/my-library";
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const next = safeNext(String(form.get("next") ?? "/my-library"));
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.nextUrl.origin;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    try {
      const supabase = await createClient();
      const callback = new URL("/auth/callback", base);
      callback.searchParams.set("next", "/update-password?to=client");
      callback.searchParams.set("return", next);
      await supabase.auth.resetPasswordForEmail(email, { redirectTo: callback.toString() });
    } catch (error) {
      console.error("Client password reset request failed:", error);
    }
  }
  const destination = new URL("/client/forgot-password?sent=1", base);
  destination.searchParams.set("next", next);
  return NextResponse.redirect(destination, 303);
}
