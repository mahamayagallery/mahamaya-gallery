"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";

const ORDER_STATUSES = ["booked", "in_progress", "delivered", "cancelled"] as const;

export async function createServiceAction(formData: FormData) {
  const { supabase, user } = await requireOwner();
  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "Photography").trim();
  const description = String(formData.get("description") || "").trim();
  const price = Number(formData.get("price"));
  const duration = String(formData.get("duration_days") || "").trim();
  const durationDays = duration ? Number(duration) : null;

  if (name.length < 2 || name.length > 120) throw new Error("Service name must be 2–120 characters.");
  if (!Number.isFinite(price) || price < 0) throw new Error("Enter a valid service price.");
  if (durationDays !== null && (!Number.isInteger(durationDays) || durationDays < 1)) {
    throw new Error("Duration must be a positive number of days.");
  }

  const { error } = await supabase.from("services").insert({
    owner_id: user.id,
    name,
    category: category.slice(0, 80) || "Photography",
    description: description.slice(0, 1000) || null,
    price,
    duration_days: durationDays,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/studio/services");
}

export async function toggleServiceAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = String(formData.get("service_id") || "");
  const active = String(formData.get("is_active") || "") === "true";
  const { error } = await supabase.from("services").update({ is_active: active }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/studio/services");
}

export async function createOrderAction(formData: FormData) {
  const { supabase, user } = await requireOwner();
  const clientId = String(formData.get("client_id") || "");
  const eventId = String(formData.get("event_id") || "").trim() || null;
  const serviceId = String(formData.get("service_id") || "").trim() || null;
  const orderNo = String(formData.get("order_no") || "").trim();
  const total = Number(formData.get("total"));
  const advancePaid = Number(formData.get("advance_paid") || 0);
  const dueDate = String(formData.get("due_date") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim();

  if (!clientId || orderNo.length < 2 || orderNo.length > 40) throw new Error("Choose a client and enter a valid order number.");
  if (!Number.isFinite(total) || total < 0 || !Number.isFinite(advancePaid) || advancePaid < 0 || advancePaid > total) {
    throw new Error("Check the order total and advance amount.");
  }

  const { data: client } = await supabase.from("clients").select("id").eq("id", clientId).maybeSingle();
  if (!client) throw new Error("Client not found.");
  if (eventId) {
    const { data: event } = await supabase.from("events").select("id").eq("id", eventId).maybeSingle();
    if (!event) throw new Error("Event not found.");
  }
  if (serviceId) {
    const { data: service } = await supabase.from("services").select("id").eq("id", serviceId).maybeSingle();
    if (!service) throw new Error("Service not found.");
  }

  const { error } = await supabase.from("orders").insert({
    owner_id: user.id,
    client_id: clientId,
    event_id: eventId,
    service_id: serviceId,
    order_no: orderNo,
    total,
    advance_paid: advancePaid,
    due_date: dueDate,
    notes: notes || null,
  });
  if (error) {
    if (error.code === "23505") throw new Error("That order number is already in use.");
    throw new Error(error.message);
  }
  revalidatePath("/studio/orders");
  revalidatePath("/studio/reports");
}

export async function updateOrderStatusAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = String(formData.get("order_id") || "");
  const status = String(formData.get("status") || "");
  if (!ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) throw new Error("Invalid order status.");
  const { error } = await supabase.from("orders").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/studio/orders");
}

export async function createExpenseAction(formData: FormData) {
  const { supabase, user } = await requireOwner();
  const category = String(formData.get("category") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const amount = Number(formData.get("amount"));
  const expenseDate = String(formData.get("expense_date") || "").trim();
  const paymentMethod = String(formData.get("payment_method") || "").trim();
  const reference = String(formData.get("reference") || "").trim();
  const notes = String(formData.get("notes") || "").trim();

  if (category.length < 2 || category.length > 80 || description.length < 2 || description.length > 160) {
    throw new Error("Enter a category and description.");
  }
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Expense amount must be greater than zero.");

  const { error } = await supabase.from("expenses").insert({
    owner_id: user.id,
    category,
    description,
    amount,
    expense_date: expenseDate || new Date().toISOString().slice(0, 10),
    payment_method: paymentMethod || null,
    reference: reference || null,
    notes: notes || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/studio/expenses");
  revalidatePath("/studio/reports");
}
