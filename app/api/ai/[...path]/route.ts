import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { GoogleGenAI, Type } from "@google/genai";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getApiOwner } from "@/lib/auth";
import { STUDIO_SERVICES } from "@/lib/studio-site-src/data/studioContent";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function aiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") throw new Error("The Gemini API key is not configured in Vercel Environment Variables.");
  return new GoogleGenAI({ apiKey });
}
function errorText(error: unknown) {
  return error instanceof Error ? error.message.slice(0, 500) : "The AI service could not complete this request.";
}

export async function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await context.params;
  const route = segments.join("/");
  if (route !== "shoot-planner") {
    const owner = await getApiOwner();
    if (!owner) return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json() as Record<string, unknown>;
    const ai = aiClient();

    if (route === "shoot-planner") {
      const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      const rateSecret = process.env.GUEST_TOKEN_SECRET || process.env.NEXT_PUBLIC_SITE_URL || "mahamaya-studio";
      const visitorHash = createHash("sha256").update(`${rateSecret}:${forwarded}`).digest("hex");
      const admin = createAdminClient();
      const { data: allowed, error: limitError } = await admin.rpc("consume_studio_ai_rate_limit", {
        p_visitor_hash: visitorHash, p_limit: 5, p_window_seconds: 600,
      });
      if (limitError) throw new Error("Studio AI rate limiting is not configured. Apply migration 0005.");
      if (!allowed) return NextResponse.json({ error: "You've reached the planner limit. Please try again in ten minutes." }, { status: 429 });

      const celebration = String(body.celebration ?? "Indian Wedding").slice(0, 100);
      const setting = String(body.setting ?? "Puri Sea Beach Sunrise").slice(0, 160);
      const mood = String(body.mood ?? "Candid & Emotional").slice(0, 100);
      const customNotes = String(body.customNotes ?? "").slice(0, 1000);
      const serviceNames = STUDIO_SERVICES.map((item) => item.title).join(", ");
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: [
          "You are the Creative Director at Mahamaya Studio in Penthakata, Puri, Odisha.",
          "Create a concise, inspiring photography and 4K film shoot plan.",
          `Celebration: ${celebration}`, `Setting: ${setting}`, `Visual mood: ${mood}`,
          customNotes ? `Client notes: ${customNotes}` : "",
          `Choose the closest service from: ${serviceNames}.`,
          "Tailor lighting, timing and coastal or heritage details authentically to Puri and Odisha.",
        ].filter(Boolean).join("\n"),
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              conceptTitle: { type: Type.STRING },
              goldenHourWindow: { type: Type.STRING },
              aestheticNotes: { type: Type.STRING },
              wardrobePalette: { type: Type.ARRAY, items: { type: Type.STRING } },
              signatureShots: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedService: { type: Type.STRING },
            },
            required: ["conceptTitle", "goldenHourWindow", "aestheticNotes", "wardrobePalette", "signatureShots", "recommendedService"],
          },
        },
      });
      const plan = JSON.parse((response.text ?? "{}").trim());
      return NextResponse.json({ plan });
    }

    if (route === "draft-reply") {
      const enquiry = (body.enquiry ?? {}) as Record<string, unknown>;
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: `Write a warm, concise WhatsApp or email reply from Mahamaya Studio (Penthakata, Puri, Odisha; phones +91-9040138393 / +91-9583138393) to client "${String(enquiry.name ?? "Guest").slice(0,100)}" about "${String(enquiry.service ?? "Wedding Photography").slice(0,160)}" on "${String(enquiry.eventDate ?? "their upcoming date").slice(0,60)}" at "${String(enquiry.location ?? "Odisha").slice(0,100)}". Client notes: "${String(enquiry.notes ?? "None").slice(0,1000)}". Keep it under 90 words, welcoming, and invite them to a quick call or studio visit.`,
      });
      return NextResponse.json({ draft: (response.text ?? "").trim() });
    }

    if (route === "analyze-photo") {
      let mimeType = "image/jpeg";
      let base64Data = "";
      const dataUrl = String(body.imageDataUrl ?? "");
      if (dataUrl.startsWith("data:image/")) {
        const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!match) return NextResponse.json({ error: "Photo analysis supports JPG, PNG and WebP." }, { status: 400 });
        mimeType = match[1];
        base64Data = match[2];
      } else {
        const src = String(body.src ?? "");
        if (!src.startsWith("/media/")) return NextResponse.json({ error: "Choose an uploaded studio image first." }, { status: 400 });
        const safePath = path.resolve(process.cwd(), "public", src.slice(1));
        const publicRoot = path.resolve(process.cwd(), "public") + path.sep;
        if (!safePath.startsWith(publicRoot)) return NextResponse.json({ error: "Invalid photo path." }, { status: 400 });
        const bytes = await readFile(safePath);
        base64Data = bytes.toString("base64");
        if (src.toLowerCase().endsWith(".png")) mimeType = "image/png";
        if (src.toLowerCase().endsWith(".webp")) mimeType = "image/webp";
      }
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: "Analyse this wedding photograph and return a concise, tasteful editorial title, the closest category from Bridal & Couture, Haldi & Mehndi, Couples & Pre-Wedding, or Ritual Details, a plausible location caption only if clearly inferable, and a short camera-style caption. Do not infer identities or sensitive personal attributes. Return JSON with title, category, location, cameraSpec." },
          ],
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING }, category: { type: Type.STRING },
              location: { type: Type.STRING }, cameraSpec: { type: Type.STRING },
            },
          },
        },
      });
      return NextResponse.json({ suggestion: JSON.parse((response.text ?? "{}").trim()) });
    }

    return NextResponse.json({ error: "Unknown AI endpoint." }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ error: errorText(error) }, { status: 502 });
  }
}
