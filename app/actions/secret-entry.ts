"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";

export async function updateSecretEntryAction(formData: FormData) {
  const { supabase, user } = await requireOwner();
  const enabled = formData.get("enabled") === "on";
  const mode = String(formData.get("mode") ?? "shortcut");
  const value = String(formData.get("value") ?? "").trim();
  if (!["shortcut", "sequence"].includes(mode)) throw new Error("Choose a valid entrance type.");
  if (value.length < 2 || value.length > 80) throw new Error("The entrance pattern must be between 2 and 80 characters.");
  if (mode === "shortcut" && !/^(Ctrl|Control|Cmd|Meta|Alt)(\+(Ctrl|Control|Cmd|Meta|Alt|Shift))*\+[A-Za-z0-9]$/i.test(value.replace(/\s+/g, ""))) {
    throw new Error("Use a key combination such as Ctrl+Shift+M or Alt+G.");
  }
  if (mode === "sequence" && value.split(/\s+/).length < 2) throw new Error("Enter a sequence of at least two keys separated by spaces.");
  const { error } = await supabase.from("site_settings").upsert({
    owner_id: user.id,
    secret_entry_enabled: enabled,
    secret_entry_mode: mode,
    secret_entry_value: value,
  }, { onConflict: "owner_id" });
  if (error) throw new Error(error.message);
  revalidatePath("/studio/settings");
}
