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
    default: "TapTic — Satu Tap, Bisnis Lebih Pintar",
    template: "%s",
  },
  description:
    "TapTic menghubungkan kartu pintar NFC & QR dengan Google Review, Wi-Fi instan, Katalog QRIS Dinamis, Kasir POS, dan Website Usaha dalam satu tap.",
  keywords: [
    "kartu google review",
    "kartu nfc google review",
    "stand akrilik google review",
    "kartu menu digital kafe",
    "kartu wifi nfc",
    "qris dinamis katalog",
    "kartu pintar umkm",
    "taptic",
  ],
  alternates: {
    canonical: appUrl,
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: appUrl,
    siteName: "TapTic",
    title: "TapTic — Satu Tap, Bisnis Lebih Pintar",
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
      <body className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
