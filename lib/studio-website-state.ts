import "server-only";
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_SOCIAL_LINKS,
  GALLERY_ITEMS,
  STUDIO_FILMS,
  STUDIO_SERVICES,
} from "@/lib/studio-site-src/data/studioContent";
import { createAdminClient } from "@/lib/supabase/server";

export type StudioWebsiteState = {
  photos: typeof GALLERY_ITEMS;
  films: typeof STUDIO_FILMS;
  services: typeof STUDIO_SERVICES;
  socials: typeof DEFAULT_SOCIAL_LINKS;
  siteContent: typeof DEFAULT_SITE_CONTENT;
  logo: { url: string | null; alt: string; updatedAt: string | null };
};

export function defaultStudioWebsiteState(): StudioWebsiteState {
  return {
    photos: structuredClone(GALLERY_ITEMS),
    films: structuredClone(STUDIO_FILMS),
    services: structuredClone(STUDIO_SERVICES),
    socials: structuredClone(DEFAULT_SOCIAL_LINKS),
    siteContent: structuredClone(DEFAULT_SITE_CONTENT),
    logo: { url: null, alt: "Mahamaya Studio", updatedAt: null },
  };
}

export async function readStudioWebsiteState(): Promise<StudioWebsiteState> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("studio_site_state")
    .select("state")
    .eq("id", "main")
    .maybeSingle();
  if (error || !data?.state) return defaultStudioWebsiteState();
  const fallback = defaultStudioWebsiteState();
  const incoming = data.state as Partial<StudioWebsiteState>;
  return {
    photos: Array.isArray(incoming.photos) ? incoming.photos : fallback.photos,
    films: Array.isArray(incoming.films) ? incoming.films : fallback.films,
    services: Array.isArray(incoming.services) ? incoming.services : fallback.services,
    socials: Array.isArray(incoming.socials) ? incoming.socials : fallback.socials,
    siteContent: incoming.siteContent ? { ...fallback.siteContent, ...incoming.siteContent } : fallback.siteContent,
    logo: incoming.logo ?? fallback.logo,
  };
}

export async function writeStudioWebsiteState(ownerId: string, state: StudioWebsiteState) {
  const admin = createAdminClient();
  const { error } = await admin.from("studio_site_state").upsert(
    { id: "main", owner_id: ownerId, state, updated_at: new Date().toISOString() },
    { onConflict: "id" }
  );
  if (error) throw new Error(error.message);
}

export async function uploadStudioImage(ownerId: string, dataUrl: string, kind: string) {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error("Invalid image upload. Use JPG, PNG, WebP or SVG.");
  const mime = match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > 3 * 1024 * 1024) throw new Error("Image must be smaller than 3 MB.");
  const extension = mime === "image/jpeg" ? "jpg" : mime.split("/")[1].replace("+xml", "");
  const path = `${ownerId}/${kind}/${crypto.randomUUID()}.${extension}`;
  const admin = createAdminClient();
  const { error } = await admin.storage.from("studio-assets").upload(path, buffer, {
    contentType: mime,
    upsert: false,
    cacheControl: "31536000",
  });
  if (error) throw new Error(error.message);
  return admin.storage.from("studio-assets").getPublicUrl(path).data.publicUrl;
}
