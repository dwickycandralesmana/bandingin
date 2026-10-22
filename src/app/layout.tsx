import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { THEME_BOOTSTRAP } from "@/lib/preferences";

export const metadata: Metadata = {
  title: "Bandingin — Kalkulator Harga Satuan",
  description:
    "Beda kemasan, mana lebih hemat? Bandingkan harga per gram, liter, atau pcs dengan promo dan cashback. Gratis, privat, dan bisa offline.",
  applicationName: "Bandingin",
  manifest: "/manifest-navy.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Bandingin" },
  icons: {
    icon: [
      { url: "/favicon-navy.ico", sizes: "32x32", type: "image/x-icon" },
      { url: "/icons/brand-navy.svg", type: "image/svg+xml" },
      { url: "/icons/icon-navy-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon-navy.png",
  },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a1d3d",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Static application-owned script with no user-controlled content; runs before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body>
        {children}
        <noscript>
          <div style={{ padding: "2rem", textAlign: "center" }}>
            Aktifkan JavaScript untuk menggunakan kalkulator. Semua perhitungan
            dilakukan di perangkatmu.
          </div>
        </noscript>
      </body>
    </html>
  );
}
