import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { createGuestToken, guestCookieName } from "@/lib/guest-token";

const bodySchema = z.object({
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
});

export async function POST(request: Request) {
  try {
    const body = bodySchema.parse(await request.json());
    const admin = createAdminClient();

    const { data: event, error } = await admin
      .from("events")
      .select("id")
      .eq("slug", body.slug)
      .eq("status", "published")
      .maybeSingle();

    if (error || !event) {
      return NextResponse.json(
        { error: "Gallery not found or not published." },
        { status: 404 }
      );
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      guestCookieName(body.slug),
      createGuestToken(body.slug),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
      }
    );

    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
