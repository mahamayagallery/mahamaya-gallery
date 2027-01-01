import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Guest access is no longer available. Please sign in to your client account." },
    {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
