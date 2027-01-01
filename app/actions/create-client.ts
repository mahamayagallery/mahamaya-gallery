"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { clientSchema } from "@/lib/validation";

export async function createClientAction(formData: FormData) {
  const { supabase, user } = await requireOwner();

  const parsed = clientSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message || "Invalid client details."
    );
  }

  const value = parsed.data;

  const { error } = await supabase.from("clients").insert({
    owner_id: user.id,
    full_name: value.full_name,
    email: value.email || null,
    phone: value.phone || null,
    notes: value.notes || null,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/studio/clients");
}
