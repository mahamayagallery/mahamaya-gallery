import { NextRequest, NextResponse } from "next/server";
import { getApiOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { readStudioWebsiteState, writeStudioWebsiteState, uploadStudioImage } from "@/lib/studio-website-state";
import { extractYoutubeVideoId } from "@/lib/studio-site-src/utils/studioLogic";

type Context = { params: Promise<{ path: string[] }> };
const jsonError = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

async function ownerOrResponse() {
  const owner = await getApiOwner();
  return owner ?? null;
}
async function allEnquiries(ownerId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("studio_enquiries")
    .select("id,name,phone,email,service,event_date,location,notes,status,admin_note,created_at")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id, name: row.name, phone: row.phone, email: row.email,
    service: row.service, eventDate: row.event_date, location: row.location,
    notes: row.notes, status: row.status, adminNote: row.admin_note, createdAt: row.created_at,
  }));
}
async function parseImage(body: Record<string, unknown>, key: string, ownerId: string, folder: string) {
  const value = body[key];
  return typeof value === "string" && value.startsWith("data:image/")
    ? uploadStudioImage(ownerId, value, folder)
    : null;
}
async function loadOwnerState() {
  return readStudioWebsiteState();
}
async function saveOwnerState(ownerId: string, state: Awaited<ReturnType<typeof loadOwnerState>>) {
  await writeStudioWebsiteState(ownerId, state);
}

export async function GET(_request: NextRequest, context: Context) {
  const owner = await ownerOrResponse();
  if (!owner) return jsonError("Owner authentication required.", 401);
  const { path } = await context.params;
  if (path.join("/") !== "overview") return jsonError("Not found.", 404);
  try {
    const state = await loadOwnerState();
    const enquiries = await allEnquiries(owner.user.id);
    return NextResponse.json({ ...state, enquiries }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not load website content.", 500);
  }
}

export async function POST(request: NextRequest, context: Context) {
  const owner = await ownerOrResponse();
  if (!owner) return jsonError("Owner authentication required.", 401);
  const { path } = await context.params;
  const resource = path[0];
  try {
    const body = await request.json() as Record<string, unknown>;
    const state = await loadOwnerState();
    const ownerId = owner.user.id;

    if (resource === "photos" && path.length === 1) {
      const title = String(body.title ?? "").trim().slice(0, 180);
      const category = String(body.category ?? "Bridal & Couture");
      const imageDataUrl = String(body.imageDataUrl ?? "");
      let src = await parseImage({ imageDataUrl }, "imageDataUrl", ownerId, "photos");
      if (!src && typeof body.src === "string" && /^https?:\/\//i.test(body.src)) src = body.src;
      if (!title || !src) return jsonError("A photo title and image are required.");
      const photo = {
        id: `photo-${crypto.randomUUID()}`, title, category,
        src, width: body.orientation === "landscape" ? 1024 : 683,
        height: body.orientation === "landscape" ? 683 : 1024,
        orientation: body.orientation === "landscape" ? "landscape" : "portrait",
        location: String(body.location ?? "Puri, Odisha").slice(0, 160),
        cameraSpec: String(body.cameraSpec ?? "").slice(0, 100),
        featured: Boolean(body.featured),
      };
      state.photos.unshift(photo as typeof state.photos[number]);
      await saveOwnerState(ownerId, state);
      return NextResponse.json({ photo, photos: state.photos }, { status: 201 });
    }

    if (resource === "logo") {
      const uploaded = await parseImage(body, "imageDataUrl", ownerId, "logo");
      const preset = body.presetUrl === null ? null : String(body.presetUrl ?? "").trim();
      const url = uploaded ?? (preset && (/^https?:\/\//i.test(preset) || preset.startsWith("/media/")) ? preset : null);
      state.logo = { url, alt: String(body.alt ?? "Mahamaya Studio").slice(0, 120), updatedAt: new Date().toISOString() };
      await saveOwnerState(ownerId, state);
      return NextResponse.json({ logo: state.logo });
    }

    if (resource === "films" && path.length === 1) {
      const title = String(body.title ?? "").trim().slice(0, 180);
      const youtubeId = extractYoutubeVideoId(String(body.youtubeId ?? ""));
      if (!title || !/^[A-Za-z0-9_-]{11}$/.test(youtubeId)) return jsonError("Enter a film title and valid YouTube video ID or URL.");
      const thumbnail = await parseImage(body, "thumbnailDataUrl", ownerId, "films");
      const film = {
        id: `film-${crypto.randomUUID()}`, youtubeId, title,
        couple: String(body.couple ?? "Featured Couple").slice(0, 120),
        format: String(body.format ?? "4K Wedding Cinema").slice(0, 100),
        duration: String(body.duration ?? "03:30").slice(0, 30),
        thumbnail: thumbnail ?? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
        location: String(body.location ?? "Puri, Odisha").slice(0, 160),
        description: String(body.description ?? "").slice(0, 2000),
      };
      state.films.unshift(film as typeof state.films[number]);
      await saveOwnerState(ownerId, state);
      return NextResponse.json({ film, films: state.films }, { status: 201 });
    }

    if (resource === "services" && path.length === 1) {
      const title = String(body.title ?? "").trim().slice(0, 160);
      const summary = String(body.summary ?? "").trim().slice(0, 1000);
      if (!title || !summary) return jsonError("Service title and description are required.");
      const service = {
        id: `svc-${crypto.randomUUID()}`,
        index: String(body.index ?? String(state.services.length + 1).padStart(2, "0")).slice(0, 12),
        title, summary, deliverables: String(body.deliverables ?? "").slice(0, 1500),
      };
      state.services.push(service as typeof state.services[number]);
      await saveOwnerState(ownerId, state);
      return NextResponse.json({ service, services: state.services }, { status: 201 });
    }

    return jsonError("Unsupported admin operation.", 404);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not save website content.", 500);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  const owner = await ownerOrResponse();
  if (!owner) return jsonError("Owner authentication required.", 401);
  const { path } = await context.params;
  const [resource, id] = path;
  if (!resource || !id) return jsonError("Resource identifier is required.");
  try {
    const body = await request.json() as Record<string, unknown>;
    const state = await loadOwnerState();
    const ownerId = owner.user.id;

    if (resource === "photos") {
      const index = state.photos.findIndex((item) => item.id === id);
      if (index < 0) return jsonError("Photo not found.", 404);
      const current = state.photos[index];
      const uploaded = await parseImage(body, "imageDataUrl", ownerId, "photos");
      state.photos[index] = {
        ...current,
        title: typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 180) : current.title,
        category: (
          body.category === "Bridal & Couture" ||
          body.category === "Haldi & Mehndi" ||
          body.category === "Couples & Pre-Wedding" ||
          body.category === "Ritual Details"
        ) ? body.category : current.category,
        location: typeof body.location === "string" ? body.location.slice(0, 160) : current.location,
        cameraSpec: typeof body.cameraSpec === "string" ? body.cameraSpec.slice(0, 100) : current.cameraSpec,
        orientation: body.orientation === "landscape" ? "landscape" : body.orientation === "portrait" ? "portrait" : current.orientation,
        width: body.orientation === "landscape" ? 1024 : 683,
        height: body.orientation === "landscape" ? 683 : 1024,
        featured: typeof body.featured === "boolean" ? body.featured : current.featured,
        ...(uploaded ? { src: uploaded } : {}),
      };
      await saveOwnerState(ownerId, state);
      return NextResponse.json({ photos: state.photos });
    }

    if (resource === "films") {
      const index = state.films.findIndex((item) => item.id === id);
      if (index < 0) return jsonError("Film not found.", 404);
      const current = state.films[index];
      const uploaded = await parseImage(body, "thumbnailDataUrl", ownerId, "films");
      const youtubeId = typeof body.youtubeId === "string" && body.youtubeId.trim() ? extractYoutubeVideoId(body.youtubeId) : current.youtubeId;
      if (!/^[A-Za-z0-9_-]{11}$/.test(youtubeId)) return jsonError("Invalid YouTube video ID.");
      state.films[index] = {
        ...current, youtubeId,
        title: typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 180) : current.title,
        couple: typeof body.couple === "string" ? body.couple.slice(0, 120) : current.couple,
        format: typeof body.format === "string" ? body.format.slice(0, 100) : current.format,
        duration: typeof body.duration === "string" ? body.duration.slice(0, 30) : current.duration,
        location: typeof body.location === "string" ? body.location.slice(0, 160) : current.location,
        description: typeof body.description === "string" ? body.description.slice(0, 2000) : current.description,
        ...(uploaded ? { thumbnail: uploaded } : {}),
      };
      await saveOwnerState(ownerId, state);
      return NextResponse.json({ films: state.films });
    }

    if (resource === "services") {
      const index = state.services.findIndex((item) => item.id === id);
      if (index < 0) return jsonError("Service not found.", 404);
      const current = state.services[index];
      state.services[index] = {
        ...current,
        index: typeof body.index === "string" && body.index.trim() ? body.index.trim().slice(0, 12) : current.index,
        title: typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 160) : current.title,
        summary: typeof body.summary === "string" && body.summary.trim() ? body.summary.trim().slice(0, 1000) : current.summary,
        deliverables: typeof body.deliverables === "string" ? body.deliverables.slice(0, 1500) : current.deliverables,
      };
      await saveOwnerState(ownerId, state);
      return NextResponse.json({ service: state.services[index], services: state.services });
    }

    if (resource === "enquiries") {
      const admin = createAdminClient();
      const patch: Record<string, string> = {};
      if (["New", "Contacted", "Quoted", "Confirmed", "Archived"].includes(String(body.status))) patch.status = String(body.status);
      if (typeof body.adminNote === "string") patch.admin_note = body.adminNote.slice(0, 3000);
      const { error } = await admin.from("studio_enquiries").update(patch)
        .eq("id", id).eq("owner_id", ownerId);
      if (error) throw error;
      return NextResponse.json({ enquiries: await allEnquiries(ownerId) });
    }

    return jsonError("Unsupported admin operation.", 404);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not update website content.", 500);
  }
}

export async function PUT(request: NextRequest, context: Context) {
  const owner = await ownerOrResponse();
  if (!owner) return jsonError("Owner authentication required.", 401);
  const { path } = await context.params;
  const resource = path.join("/");
  try {
    const body = await request.json() as Record<string, unknown>;
    const state = await loadOwnerState();
    if (resource === "socials") {
      if (!Array.isArray(body.socials)) return jsonError("Social links array is required.");
      state.socials = body.socials.map((item: Record<string, unknown>, i: number) => ({
        id: String(item.id ?? `social-${Date.now()}-${i}`),
        platform: String(item.platform ?? "website") as typeof state.socials[number]["platform"],
        label: String(item.label ?? "Social").trim().slice(0, 100),
        handle: String(item.handle ?? "").trim().slice(0, 120),
        url: String(item.url ?? "").trim().slice(0, 500),
        enabled: Boolean(item.enabled),
      })).filter((item) => item.label.length > 0) as typeof state.socials;
      await saveOwnerState(owner.user.id, state);
      return NextResponse.json({ socials: state.socials });
    }

    if (resource === "site-content") {
      const incoming = (body.siteContent ?? {}) as Record<string, unknown>;
      const next = { ...state.siteContent, ...incoming } as typeof state.siteContent;
      const aboutImage = await parseImage(body, "aboutImageDataUrl", owner.user.id, "about");
      if (aboutImage) next.aboutImageSrc = aboutImage;
      const slideUploads = (body.slideUploads ?? {}) as Record<string, string>;
      if (Array.isArray(incoming.heroSlides)) {
        next.heroSlides = await Promise.all((incoming.heroSlides as Array<Record<string, unknown>>).map(async (slide) => {
          const uploaded = slideUploads[String(slide.id)];
          return { ...slide, src: uploaded ? await uploadStudioImage(owner.user.id, uploaded, "hero") : String(slide.src ?? "") };
        })) as typeof next.heroSlides;
      }
      state.siteContent = next;
      await saveOwnerState(owner.user.id, state);
      return NextResponse.json({ siteContent: state.siteContent });
    }
    return jsonError("Unsupported admin operation.", 404);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not save website settings.", 500);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  const owner = await ownerOrResponse();
  if (!owner) return jsonError("Owner authentication required.", 401);
  const { path } = await context.params;
  const [resource, id] = path;
  if (!resource || !id) return jsonError("Resource identifier is required.");
  try {
    if (resource === "enquiries") {
      const admin = createAdminClient();
      const { error } = await admin.from("studio_enquiries").delete().eq("id", id).eq("owner_id", owner.user.id);
      if (error) throw error;
      return NextResponse.json({ enquiries: await allEnquiries(owner.user.id) });
    }
    const state = await loadOwnerState();
    if (resource === "photos") {
      state.photos = state.photos.filter((item) => item.id !== id);
      await saveOwnerState(owner.user.id, state);
      return NextResponse.json({ photos: state.photos });
    }
    if (resource === "films") {
      state.films = state.films.filter((item) => item.id !== id);
      await saveOwnerState(owner.user.id, state);
      return NextResponse.json({ films: state.films });
    }
    if (resource === "services") {
      state.services = state.services.filter((item) => item.id !== id);
      await saveOwnerState(owner.user.id, state);
      return NextResponse.json({ services: state.services });
    }
    return jsonError("Unsupported admin operation.", 404);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not delete website content.", 500);
  }
}
