import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { error: "Public event listings are no longer available." },
    {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
