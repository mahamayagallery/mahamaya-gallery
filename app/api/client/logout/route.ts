import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) return new NextResponse("Could not sign out. Please try again.", { status: 500 });
  return NextResponse.redirect(new URL("/client/login", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"), 303);
}
