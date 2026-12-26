import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const COOKIE_PREFIX = "mg_guest_";
type GuestPayload = { slug: string; exp: number; sid: string };
function secret() {
  const value = process.env.GUEST_TOKEN_SECRET;
  if (!value || value.length < 32) throw new Error("GUEST_TOKEN_SECRET must contain at least 32 characters.");
  return value;
}
function sign(value: string) { return createHmac("sha256", secret()).update(value).digest("base64url"); }
export function guestCookieName(slug: string) { return `${COOKIE_PREFIX}${slug.replace(/[^a-z0-9-]/g, "")}`; }
export function createGuestToken(slug: string, days = 7) {
  const payload: GuestPayload = { slug, exp: Math.floor(Date.now() / 1000) + days * 86400, sid: randomUUID() };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}
export function verifyGuestToken(token: string | undefined, slug: string): GuestPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as GuestPayload;
    if (payload.slug !== slug || payload.exp <= Math.floor(Date.now() / 1000) || !payload.sid) return null;
    return payload;
  } catch { return null; }
}
