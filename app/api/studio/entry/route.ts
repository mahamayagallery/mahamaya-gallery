import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("site_settings")
      .select("secret_entry_enabled,secret_entry_mode,secret_entry_value")
      .limit(1).maybeSingle();
    return NextResponse.json({
      enabled: data?.secret_entry_enabled ?? true,
      mode: data?.secret_entry_mode ?? "shortcut",
      value: data?.secret_entry_value ?? "Ctrl+Shift+M",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ enabled: true, mode: "shortcut", value: "Ctrl+Shift+M" }, { headers: { "Cache-Control": "no-store" } });
  }
}
