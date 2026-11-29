"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Star,
  Wifi,
  Copy,
  Check,
  QrCode,
  Eye,
  EyeOff,
  MapPin,
  MessageCircle,
  ExternalLink,
  ShoppingBag,
  Store,
  Sparkles,
} from "lucide-react";
import { buildWifiQrPayload, formatRupiah, normalizeWhatsApp } from "@/lib/utils";
import QrModal from "./QrModal";
import SocialIcon from "./SocialIcon";

export interface PublicCardData {
  slug: string;
  businessName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  accentColor: string;
  theme: "clean" | "dark" | "warm";
  showGoogleReview: boolean;
  googleReviewUrl: string;
  googleReviewText: string;
  showWifi: boolean;
  wifiSsid: string;
  wifiPassword: string;
  wifiSecurity: string;
  showContact: boolean;
  whatsappNumber: string;
  whatsappMessage: string;
  address: string;
  mapsUrl: string;
  showSocials: boolean;
  showCatalog: boolean;
  catalogTitle: string;
  socials: { id: string; platform: string; label: string; url: string }[];
  products: {
    id: string;
    name: string;
    category: string;
    price: number;
    description: string;
    imageUrl: string;
    isAvailable: boolean;
    isFeatured: boolean;
  }[];
}

const PLATFORM_LABELS: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  youtube: "YouTube",
  threads: "Threads",
  x: "X (Twitter)",
  shopee: "Shopee",
  tokopedia: "Tokopedia",
  gofood: "GoFood",
  grabfood: "GrabFood",
  website: "Website",
  other: "Tautan",
};

export default function PublicCardView({ card }: { card: PublicCardData }) {
  const [showPass, setShowPass] = useState(false);
  const [copiedWifi, setCopiedWifi] = useState(false);
  const [showWifiQr, setShowWifiQr] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  useEffect(() => {
    fetch(`/api/cards/${encodeURIComponent(card.slug)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "view" }),
    }).catch(() => {});
  }, [card.slug]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    card.products.forEach((p) => set.add(p.category || "Umum"));
    return ["Semua", ...Array.from(set)];
  }, [card.products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "Semua") return card.products;
    return card.products.filter((p) => (p.category || "Umum") === selectedCategory);
  }, [card.products, selectedCategory]);

  const isDark = card.theme === "dark";
  const isWarm = card.theme === "warm";

  const pageBg = isDark
    ? "bg-slate-950 text-slate-100"
    : isWarm
      ? "bg-amber-50/70 text-slate-900"
      : "bg-slate-100 text-slate-900";

  const cardSurface = isDark
    ? "border-slate-800 bg-slate-900 text-slate-100"
    : isWarm
      ? "border-amber-200/80 bg-white text-slate-900"
      : "border-slate-200/80 bg-white text-slate-900";

  const mutedText = isDark ? "text-slate-400" : "text-slate-500";
  const subSurface = isDark ? "bg-slate-800/80 border-slate-700" : "bg-slate-50 border-slate-200";

  const normalizedWa = normalizeWhatsApp(card.whatsappNumber);
  const waBaseUrl = normalizedWa
    ? `https://wa.me/${normalizedWa}?text=${encodeURIComponent(card.whatsappMessage || "")}`
    : "";

  function handleCopyWifi() {
    navigator.clipboard.writeText(card.wifiPassword);
    setCopiedWifi(true);
    setTimeout(() => setCopiedWifi(false), 2000);
  }

  function handleReviewClick() {
    fetch(`/api/cards/${encodeURIComponent(card.slug)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "review" }),
    }).catch(() => {});
  }

  return (
    <div className={`min-h-screen px-4 py-6 sm:py-10 ${pageBg}`}>
      <div className="mx-auto w-full max-w-md space-y-4">
        {/* Business Profile Header */}
        <div className={`overflow-hidden rounded-3xl border shadow-sm ${cardSurface}`}>
          <div className="h-24 w-full" style={{ backgroundColor: card.accentColor }} />
          <div className="-mt-12 px-6 pb-6 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white shadow-md">
              {card.logoUrl ? (
                <img
                  src={card.logoUrl}
                  alt={card.businessName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-10 w-10 text-slate-400" />
              )}
            </div>
            <h1 className="mt-3 text-xl font-extrabold tracking-tight">
              {card.businessName || "Kartu Bisnis"}
            </h1>
            {card.tagline && <p className={`mt-0.5 text-sm font-medium ${mutedText}`}>{card.tagline}</p>}
            {card.description && (
              <p className={`mt-2.5 text-xs leading-relaxed ${mutedText}`}>{card.description}</p>
            )}
          </div>
        </div>

        {/* Google Review CTA */}
        {card.showGoogleReview && card.googleReviewUrl && (
          <a
            href={card.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleReviewClick}
            style={{ backgroundColor: card.accentColor }}
            className="flex items-center justify-between gap-3 rounded-2xl p-4 text-white shadow-md transition hover:opacity-95 active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <Star className="h-6 w-6 fill-amber-300 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                  ))}
                </div>
                <p className="mt-0.5 text-sm font-bold leading-snug">
                  {card.googleReviewText || "Beri Kami Ulasan di Google"}
                </p>
              </div>
            </div>
            <ExternalLink className="h-5 w-5 shrink-0 opacity-80" />
          </a>
        )}

        {/* Quick Contact & Location */}
        {card.showContact && (normalizedWa || card.mapsUrl || card.address) && (
          <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
            <div className="grid grid-cols-2 gap-2.5">
              {normalizedWa && (
                <a
                  href={waBaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat WhatsApp
                </a>
              )}
              {card.mapsUrl && (
                <a
                  href={card.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold ${
                    isDark
                      ? "border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <MapPin className="h-4 w-4 text-red-500" />
                  Petunjuk Arah
                </a>
              )}
            </div>
            {card.address && (
              <div className={`mt-3 flex items-start gap-2 text-xs ${mutedText}`}>
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{card.address}</span>
              </div>
            )}
          </div>
        )}

        {/* Wi-Fi Card */}
        {card.showWifi && card.wifiSsid && (
          <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600">
                  <Wifi className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">Wi-Fi Gratis</h2>
                  <p className={`text-xs ${mutedText}`}>Jaringan: {card.wifiSsid}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWifiQr(true)}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${subSurface}`}
              >
                <QrCode className="h-3.5 w-3.5" />
                QR Wi-Fi
              </button>
            </div>

            {card.wifiSecurity !== "nopass" && card.wifiPassword && (
              <div className={`mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${subSurface}`}>
                <div className="min-w-0 flex-1">
                  <span className={`block text-[10px] uppercase tracking-wider ${mutedText}`}>
                    Password Wi-Fi
                  </span>
                  <span className="font-mono text-sm font-bold">
                    {showPass ? card.wifiPassword : "••••••••••••"}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className={`rounded-lg p-1.5 ${mutedText} hover:opacity-80`}
                    title={showPass ? "Sembunyikan" : "Lihat password"}
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyWifi}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    {copiedWifi ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Salin
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Social Links */}
        {card.showSocials && card.socials.length > 0 && (
          <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
            <h2 className="mb-3 text-sm font-bold">Sosial Media & Tautan</h2>
            <div className="space-y-2">
              {card.socials.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition hover:opacity-90 ${subSurface}`}
                >
                  <div className="flex items-center gap-3">
                    <SocialIcon platform={item.platform} size="md" />
                    <div>
                      <div className="text-xs font-bold">{item.label}</div>
                      <div className={`text-[11px] ${mutedText}`}>
                        {PLATFORM_LABELS[item.platform] || item.platform}
                      </div>
                    </div>
                  </div>
                  <ExternalLink className={`h-4 w-4 ${mutedText}`} />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Product / Menu Catalog */}
        {card.showCatalog && card.products.length > 0 && (
          <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
            <div className="mb-3 flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" style={{ color: card.accentColor }} />
              <h2 className="text-sm font-bold">{card.catalogTitle || "Katalog Produk & Menu"}</h2>
            </div>

            {categories.length > 2 && (
              <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      style={active ? { backgroundColor: card.accentColor } : undefined}
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? "text-white"
                          : isDark
                            ? "bg-slate-800 text-slate-300"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-3">
              {filteredProducts.map((prod) => (
                <div
                  key={prod.id}
                  className={`flex gap-3 rounded-xl border p-3 ${subSurface} ${
                    !prod.isAvailable ? "opacity-60" : ""
                  }`}
                >
                  {prod.imageUrl ? (
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      className="h-20 w-20 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-200/60 text-slate-400">
                      <ShoppingBag className="h-6 w-6" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold leading-snug">{prod.name}</h3>
                      {prod.isFeatured && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Sparkles className="h-2.5 w-2.5" /> Favorit
                        </span>
                      )}
                    </div>
                    {prod.description && (
                      <p className={`mt-1 line-clamp-2 text-xs ${mutedText}`}>{prod.description}</p>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold" style={{ color: card.accentColor }}>
                        {prod.price > 0 ? formatRupiah(prod.price) : "Hubungi Kami"}
                      </span>

                      {!prod.isAvailable ? (
                        <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          Habis
                        </span>
                      ) : (
                        normalizedWa && (
                          <a
                            href={`https://wa.me/${normalizedWa}?text=${encodeURIComponent(
                              `Halo ${card.businessName}, saya tertarik dengan *${prod.name}*`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3 w-3" /> Pesan
                          </a>
                        )
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className={`pt-2 text-center text-[11px] ${mutedText}`}>
          Powered by <span className="font-bold">TapTic</span> • Smart NFC & QR Hub
        </footer>
      </div>

      {showWifiQr && (
        <QrModal
          title={`Wi-Fi: ${card.wifiSsid}`}
          subtitle="Scan QR ini menggunakan kamera HP untuk terhubung ke Wi-Fi"
          value={buildWifiQrPayload(card.wifiSsid, card.wifiPassword, card.wifiSecurity)}
          onClose={() => setShowWifiQr(false)}
        />
      )}
    </div>
  );
}
