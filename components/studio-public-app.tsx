"use client";

import App from "@/lib/studio-site-src/App";
import type { StudioView } from "@/lib/studio-site-src/components/Navbar";
import { SecretAdminShortcut } from "@/components/secret-admin-shortcut";

export function StudioPublicApp({ initialView = "home" }: { initialView?: StudioView }) {
  return (
    <>
      <SecretAdminShortcut />
      <App initialView={initialView} />
    </>
  );
}
