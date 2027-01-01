import { NextResponse } from "next/server";
import { readStudioWebsiteState } from "@/lib/studio-website-state";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await readStudioWebsiteState();
    return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Studio content is temporarily unavailable." }, { status: 503 });
  }
}
