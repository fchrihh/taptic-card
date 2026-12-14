import type { Metadata, Viewport } from "next";
import { getAppBaseUrl } from "@/lib/utils";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#2563eb",
};

const appUrl = getAppBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "TapTic Card — Kartu Pintar NFC & QR, Kasir POS & Website UMKM",
    template: "%s",
  },
  description:
    "TapTic Card menghubungkan kartu pintar NFC & QR dengan Google Review, Multi Wi-Fi instan, Katalog QRIS Dinamis, Kasir POS, dan Website Usaha dalam satu tap.",
  keywords: [
    "taptic card",
    "taptic",
    "taptic indonesia",
    "kartu google review",
    "kartu nfc google review",
    "stand akrilik google review",
    "kartu menu digital kafe",
    "kartu wifi nfc",
    "qris dinamis katalog",
    "kasir pos umkm",
    "kartu pintar umkm",
  ],
  alternates: {
    canonical: appUrl,
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: appUrl,
    siteName: "TapTic Card",
    title: "TapTic Card — Kartu Pintar NFC & QR, Kasir POS & Website UMKM",
    description:
      "Hubungkan kartu pintar NFC & QR ke Google Review, Wi-Fi, Katalog QRIS Dinamis, Kasir POS, dan Website Usaha.",
    images: ["/logo-taptic.png"],
  },
  icons: {
    icon: [
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon-taptic.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icon-48.png",
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "TapTic",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
