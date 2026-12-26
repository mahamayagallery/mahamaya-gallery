import { describe, expect, it } from "vitest";
import { formatINR, slugify, mediaKind } from "@/lib/format";
describe("format helpers",()=>{
 it("makes safe event slugs",()=>expect(slugify("Aditi & Rahul's Wedding")).toBe("aditi-rahul-s-wedding"));
 it("classifies media",()=>{expect(mediaKind("image/jpeg")).toBe("image");expect(mediaKind("video/mp4")).toBe("video");expect(mediaKind("application/pdf")).toBe("document");});
 it("formats INR amounts",()=>expect(formatINR(1200)).toContain("1,200"));
});
