import type { Metadata } from "next";
import "./globals.css";

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://taptic.my.id").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "TapTic — Kartu Google Review NFC & QR, Menu Digital & Wi-Fi UMKM",
    template: "%s",
  },
  description:
    "Platform kartu pintar NFC & QR untuk Google Review, Wi-Fi otomatis, sosial media, katalog pemesanan QRIS dinamis, dan link bisnis UMKM, kafe & toko.",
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
    title: "TapTic — Kartu Google Review NFC & Hub Bisnis Pintar",
    description:
      "Satu kartu pintar NFC & QR untuk Google Review, Wi-Fi, Sosmed, dan Katalog Pemesanan QRIS Dinamis.",
    images: ["/logo-taptic.png"],
  },
  icons: {
    icon: "/favicon-taptic.png",
    shortcut: "/favicon-taptic.png",
    apple: "/favicon-taptic.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
