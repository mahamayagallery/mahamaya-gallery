import { z } from "zod";
export const eventSchema = z.object({ title: z.string().trim().min(2).max(100), description: z.string().max(2000).optional(), event_date: z.string().optional(), venue: z.string().max(160).optional(), guest_passcode: z.string().min(4).max(32) });
export const clientSchema = z.object({ full_name: z.string().trim().min(2).max(120), email: z.email().optional().or(z.literal("")), phone: z.string().max(40).optional(), notes: z.string().max(3000).optional() });
export const inquirySchema = z.object({ name: z.string().trim().min(2).max(120), email: z.email(), phone: z.string().max(40).optional(), event_type: z.string().max(80).optional(), event_date: z.string().optional(), message: z.string().max(3000).optional() });
