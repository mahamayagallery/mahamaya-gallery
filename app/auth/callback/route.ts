import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value:string) {
  if (value === "/my-library" || value === "/update-password" || value === "/update-password?to=client") return value;
  if (/^\/g\/[a-z0-9-]+(?:\?page=[1-9][0-9]*)?$/.test(value)) return value;
  if (/^\/invite\/[a-f0-9]{64}$/i.test(value)) return value;
  return "/my-library";
}

export async function GET(request:NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next") || "/my-library");
  if (code) {
    const supabase = await createClient();
    const {error} = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/client/login?error=expired",request.url));
  }
  return NextResponse.redirect(new URL(next,request.url));
}
