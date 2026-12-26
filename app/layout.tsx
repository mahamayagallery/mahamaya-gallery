import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = {
  title: "Mahamaya Gallery | Every Moment. Everyone. Found.",
  description: "Private wedding photography galleries, beautifully delivered.",
  applicationName: "Mahamaya Gallery",
};
export const viewport: Viewport = { themeColor: "#2a2021", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
