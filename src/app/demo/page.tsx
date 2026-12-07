import type { Metadata } from "next";
import DemoShowcase from "@/components/DemoShowcase";

export const metadata: Metadata = {
  title: "Demo Live Kartu Pintar & Website — TapTic Card",
  description:
    "Coba langsung tampilan interaktif Kartu Pintar NFC & QR TapTic (Google Review, Multi Wi-Fi, Katalog Menu, Promo) dan Website Subdomain SEO.",
};

export default function DemoPage() {
  const adminWa = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "6281234567890").replace(/\D/g, "");
  const waOrderUrl = `https://wa.me/${adminWa}?text=${encodeURIComponent(
    "Halo Admin TapTic, saya sudah lihat Demo Live dan tertarik pesan kartu pintar TapTic!"
  )}`;

  return <DemoShowcase waOrderUrl={waOrderUrl} />;
}
