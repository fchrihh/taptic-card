import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TapTic — Satu Tap, Bisnis Lebih Pintar",
    short_name: "TapTic",
    description:
      "Platform kartu pintar NFC & QR, Katalog QRIS Dinamis, Kasir POS, dan Website Usaha UMKM.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#2563eb",
    orientation: "any",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/favicon-taptic.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
