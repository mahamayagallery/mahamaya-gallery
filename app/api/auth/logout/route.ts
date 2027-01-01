import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Logout failed:", error.message);
    return new NextResponse("Could not sign out. Please try again.", {
      status: 500,
    });
  }

  return new NextResponse(null, {
  status: 303,
  headers: {
    Location: "/login",
  },
});
}
