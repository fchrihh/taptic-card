"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Globe, MessageCircle, Smartphone, Sparkles } from "lucide-react";
import PublicCardView, { type PublicCardData } from "@/components/PublicCardView";
import WebsiteRenderer from "@/components/website/WebsiteRenderer";
import { buildTemplateConfig } from "@/lib/website";

const DEMO_CARD: PublicCardData = {
  slug: "demo-kopisenja",
  businessName: "Kopi Senja Nusantara",
  tagline: "Specialty Coffee, Artisan Pastry & Cozy Workspace",
  description:
    "Nikmati kopi arabika pilihan dari petani Nusantara dengan suasana nyaman, Wi-Fi cepat di setiap lantai, dan pemesanan QRIS langsung dari meja.",
  logoUrl: "/logo-taptic.png",
  accentColor: "#2563eb",
  theme: "warm",
  hideBranding: false,
  showGoogleReview: true,
  googleReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJ_demo",
  googleReviewText: "Beri Ulasan Bintang 5 di Google",
  showPromo: true,
  promoTitle: "Diskon 10% Khusus Hari Ini!",
  promoText: "Gunakan kode voucher SENJA10 di keranjang belanja atau tunjukkan ke kasir.",
  promoCode: "SENJA10",
  promoDiscountType: "PERCENT",
  promoDiscountValue: 10,
  promoMinOrder: 30000,
  showHours: true,
  openTime: "07:00",
  closeTime: "23:00",
  openDays: "0,1,2,3,4,5,6",
  showPayment: true,
  qrisImageUrl: "",
  hasDynamicQris: true,
  bankName: "BCA",
  bankAccountNumber: "1234567890",
  bankAccountHolder: "Kopi Senja Nusantara",
  enableOrdering: false,
  enableTableNumber: true,
  enableUniqueCode: true,
  taxPercent: 0,
  serviceChargePercent: 0,
  tableCount: 15,
  initialTable: "04",
  enableLoyalty: false,
  loyaltyTarget: 10,
  loyaltyReward: "Gratis 1 Es Kopi Susu Gula Aren",
  loyaltyMinOrder: 25000,
  showWifi: true,
  wifiSsid: "KopiSenja_Lt1_5G",
  wifiPassword: "ngopienak2026",
  wifiSecurity: "WPA",
  wifiNetworks: [
    {
      id: "demo-w1",
      label: "Lantai 1 (Indoor AC)",
      ssid: "KopiSenja_Lt1_5G",
      password: "ngopienak2026",
      security: "WPA",
    },
    {
      id: "demo-w2",
      label: "Lantai 2 (Rooftop & Smoking)",
      ssid: "KopiSenja_Rooftop",
      password: "senjarooftop",
      security: "WPA",
    },
  ],
  showContact: true,
  whatsappNumber: "6281234567890",
  whatsappMessage: "Halo Kopi Senja Nusantara, saya mau tanya info reservasi meja.",
  address: "Jl. Raya Ketintang No. 88, Surabaya, Jawa Timur",
  mapsUrl: "https://maps.google.com/?q=Surabaya",
  showSocials: true,
  showCatalog: true,
  catalogTitle: "Menu Favorit & Signature",
  socials: [
    {
      id: "ds-1",
      platform: "instagram",
      label: "@kopisenja.nusantara",
      url: "https://instagram.com",
    },
    {
      id: "ds-2",
      platform: "tiktok",
      label: "@kopisenja.id",
      url: "https://tiktok.com",
    },
    {
      id: "ds-3",
      platform: "gofood",
      label: "Pesan via GoFood",
      url: "https://gofood.co.id",
    },
  ],
  products: [
    {
      id: "dp-1",
      name: "Es Kopi Susu Gula Aren",
      category: "Kopi",
      price: 24000,
      description: "Espresso house blend dengan susu segar dan gula aren organik pilihan.",
      imageUrl: "",
      isAvailable: true,
      isFeatured: true,
      stock: null,
      variants: [
        {
          id: "vg-1",
          name: "Ukuran",
          required: true,
          multiple: false,
          options: [
            { id: "vo-1", label: "Regular", priceDelta: 0 },
            { id: "vo-2", label: "Large", priceDelta: 5000 },
          ],
        },
      ],
    },
    {
      id: "dp-2",
      name: "Matcha Ceremonial Latte",
      category: "Non-Kopi",
      price: 28000,
      description: "Pure Uji Matcha Jepang dengan tekstur creamy lembut, bisa panas atau dingin.",
      imageUrl: "",
      isAvailable: true,
      isFeatured: true,
      stock: 12,
      variants: [],
    },
    {
      id: "dp-3",
      name: "Butter Croissant",
      category: "Pastry",
      price: 22000,
      description: "Dipanggang fresh setiap pagi dengan French butter renyah berlapis.",
      imageUrl: "",
      isAvailable: true,
      isFeatured: false,
      stock: null,
      variants: [],
    },
    {
      id: "dp-4",
      name: "Rice Bowl Chicken Teriyaki",
      category: "Makanan",
      price: 35000,
      description: "Ayam fillet panggang saus teriyaki hangat dengan telur setengah matang.",
      imageUrl: "",
      isAvailable: true,
      isFeatured: false,
      stock: 8,
      variants: [],
    },
  ],
};

const DEMO_WEBSITE_CONFIG = buildTemplateConfig(
  "cafe",
  DEMO_CARD.businessName,
  DEMO_CARD.tagline
);

export default function DemoShowcase({ waOrderUrl }: { waOrderUrl: string }) {
  const [mode, setMode] = useState<"card" | "website">("card");

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top Interactive Demo Switcher Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Beranda
            </Link>
            <span className="hidden items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-700 md:inline-flex">
              <Sparkles className="h-3 w-3" /> Mode Demo Interaktif
            </span>
          </div>

          <a
            href={waOrderUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 sm:order-3 sm:px-3.5 sm:py-2"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Pesan Kartu
          </a>

          <div className="grid w-full grid-cols-2 rounded-xl bg-slate-100 p-1 sm:order-2 sm:inline-flex sm:w-auto">
            <button
              type="button"
              onClick={() => setMode("card")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                mode === "card"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              Kartu Pintar
            </button>
            <button
              type="button"
              onClick={() => setMode("website")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                mode === "website"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Globe className="h-3.5 w-3.5 shrink-0" />
              Website
            </button>
          </div>
        </div>
      </header>

      {mode === "card" ? (
        <div className="mx-auto max-w-md py-4 sm:py-8">
          <div className="overflow-hidden sm:rounded-[32px] sm:border-4 sm:border-slate-900 sm:shadow-2xl">
            <PublicCardView card={DEMO_CARD} />
          </div>
        </div>
      ) : (
        <WebsiteRenderer card={DEMO_CARD} config={DEMO_WEBSITE_CONFIG} previewMode />
      )}
    </div>
  );
}
