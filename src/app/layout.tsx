import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TapTic — Kartu Pintar Google Review & Hub Bisnis",
  description:
    "Platform manajemen kartu NFC & QR pintar untuk Google Review, Wi-Fi, Sosial Media, dan Katalog Produk bisnis Anda.",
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
