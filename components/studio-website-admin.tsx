"use client";

import { useRouter } from "next/navigation";
import { AdminPortalModal } from "@/lib/studio-site-src/components/AdminPortalModal";

export function StudioWebsiteAdmin() {
  const router = useRouter();
  return (
    <AdminPortalModal
      isOpen
      onClose={() => router.push("/studio")}
      onStudioUpdated={() => router.refresh()}
    />
  );
}
