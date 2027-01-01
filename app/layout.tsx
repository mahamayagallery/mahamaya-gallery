
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SecretAdminShortcut } from "@/components/secret-admin-shortcut";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mahamaya Studio | Wedding Photography & Cinematography",
  description:
    "Mahamaya Studio — wedding photography, cinematic films and private guest galleries in Puri, Odisha.",
  applicationName: "Mahamaya Studio",
};

export const viewport: Viewport = {
  themeColor: "#070709",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SecretAdminShortcut />
        {children}
      </body>
    </html>
  );
}
