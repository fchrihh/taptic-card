"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
  Tag,
  Clock,
  Wallet,
  X,
  Plus,
  Minus,
  ShoppingCart,
  Utensils,
  Loader2,
  Info,
} from "lucide-react";
import { buildWifiQrPayload, formatRupiah, getAppBaseUrl, normalizeWhatsApp } from "@/lib/utils";
import { calcTotals } from "@/lib/pos";
import { saveRecentOrder } from "@/lib/recent-orders";
import {
  buildCartLineKey,
  resolveSelectedVariants,
  type VariantGroup,
} from "@/lib/variants";
import type { WifiNetworkItem } from "@/lib/wifi";
import QrModal from "./QrModal";
import RecentOrderBanner from "./RecentOrderBanner";
import { DELIVERY_PLATFORMS, getPlatformConfig } from "@/lib/socials";
import SocialIcon from "./SocialIcon";
import VariantPickerModal from "./VariantPickerModal";
import LoyaltyCardWidget from "./LoyaltyCardWidget";

export interface PublicCardData {
  slug: string;
  businessName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  accentColor: string;
  theme: "clean" | "dark" | "warm";
  hideBranding: boolean;
  showGoogleReview: boolean;
  googleReviewUrl: string;
  googleReviewText: string;
  showPromo: boolean;
  promoTitle: string;
  promoText: string;
  promoCode: string;
  promoDiscountType?: "NONE" | "PERCENT" | "NOMINAL";
  promoDiscountValue?: number;
  promoMinOrder?: number;
  enableLoyalty?: boolean;
  loyaltyTarget?: number;
  loyaltyReward?: string;
  loyaltyMinOrder?: number;
  showHours: boolean;
  openTime: string;
  closeTime: string;
  openDays: string;
  showPayment: boolean;
  qrisImageUrl: string;
  hasDynamicQris: boolean;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  enableOrdering: boolean;
  enableTableNumber: boolean;
  enableUniqueCode: boolean;
  taxPercent: number;
  serviceChargePercent: number;
  tableCount: number;
  initialTable: string;
  showWifi: boolean;
  wifiSsid: string;
  wifiPassword: string;
  wifiSecurity: string;
  wifiNetworks?: WifiNetworkItem[];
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
    stock?: number | null;
    variants?: VariantGroup[];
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
  const router = useRouter();
  const [revealedWifiId, setRevealedWifiId] = useState<string | null>(null);
  const [copiedWifiId, setCopiedWifiId] = useState<string | null>(null);
  const [copiedPromo, setCopiedPromo] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);
  const [activeWifiQr, setActiveWifiQr] = useState<WifiNetworkItem | null>(null);

  const wifiList: WifiNetworkItem[] = useMemo(() => {
    if (card.wifiNetworks && card.wifiNetworks.length > 0) return card.wifiNetworks;
    if (card.wifiSsid.trim()) {
      return [
        {
          id: "wifi-1",
          label: "",
          ssid: card.wifiSsid.trim(),
          password: card.wifiPassword || "",
          security: (card.wifiSecurity === "WEP" || card.wifiSecurity === "nopass"
            ? card.wifiSecurity
            : "WPA") as "WPA" | "WEP" | "nopass",
        },
      ];
    }
    return [];
  }, [card.wifiNetworks, card.wifiSsid, card.wifiPassword, card.wifiSecurity]);
  const [showQrisModal, setShowQrisModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [isOpenNow, setIsOpenNow] = useState<boolean | null>(null);

  // Cart & Ordering state (PRO)
  const [cart, setCart] = useState<
    Record<string, { productId: string; optionIds: string[]; quantity: number }>
  >({});
  const [variantTarget, setVariantTarget] = useState<PublicCardData["products"][number] | null>(
    null
  );
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [orderType, setOrderType] = useState<"DINE_IN" | "TAKEAWAY">("DINE_IN");
  const [tableNumber, setTableNumber] = useState(card.initialTable || "");
  const [orderNotes, setOrderNotes] = useState("");
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState("");
  const [voucherMsg, setVoucherMsg] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"QRIS" | "CASH">(
    card.hasDynamicQris || card.qrisImageUrl ? "QRIS" : "CASH"
  );
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  const hasActiveVoucher = Boolean(
    card.showPromo &&
      card.promoCode.trim() &&
      card.promoDiscountType &&
      card.promoDiscountType !== "NONE" &&
      (card.promoDiscountValue || 0) > 0
  );

  const productMap = useMemo(() => new Map(card.products.map((p) => [p.id, p])), [card.products]);

  const cartEntries = useMemo(() => {
    const list: {
      key: string;
      product: PublicCardData["products"][number];
      optionIds: string[];
      suffix: string;
      unitPrice: number;
      quantity: number;
      subtotal: number;
    }[] = [];
    for (const [key, line] of Object.entries(cart)) {
      if (line.quantity <= 0) continue;
      const product = productMap.get(line.productId);
      if (!product) continue;
      const resolved = resolveSelectedVariants(product.variants || [], line.optionIds);
      const extra = resolved.ok ? resolved.extraPrice : 0;
      const suffix = resolved.ok ? resolved.suffix : "";
      const unitPrice = product.price + extra;
      list.push({
        key,
        product,
        optionIds: line.optionIds,
        suffix,
        unitPrice,
        quantity: line.quantity,
        subtotal: unitPrice * line.quantity,
      });
    }
    return list;
  }, [cart, productMap]);

  const productQtyMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of cartEntries) {
      m[e.product.id] = (m[e.product.id] || 0) + e.quantity;
    }
    return m;
  }, [cartEntries]);

  const cartCount = useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.quantity, 0),
    [cartEntries]
  );
  const cartTotal = useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.subtotal, 0),
    [cartEntries]
  );

  const voucherValid =
    hasActiveVoucher &&
    appliedVoucher.trim().toUpperCase() === card.promoCode.trim().toUpperCase() &&
    cartTotal >= (card.promoMinOrder || 0);

  const cartTotals = useMemo(
    () =>
      calcTotals(cartTotal, {
        discountType: voucherValid ? card.promoDiscountType : "NONE",
        discountValue: voucherValid ? card.promoDiscountValue || 0 : 0,
        servicePercent: card.serviceChargePercent,
        taxPercent: card.taxPercent,
      }),
    [
      cartTotal,
      voucherValid,
      card.promoDiscountType,
      card.promoDiscountValue,
      card.serviceChargePercent,
      card.taxPercent,
    ]
  );

  function addLine(productId: string, optionIds: string[] = [], delta = 1) {
    const key = buildCartLineKey(productId, optionIds);
    setCart((prev) => {
      const existing = prev[key];
      const nextQty = Math.max(0, (existing?.quantity || 0) + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: { productId, optionIds, quantity: nextQty } };
    });
  }

  function updateLineQty(key: string, delta: number) {
    setCart((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      const nextQty = Math.max(0, existing.quantity + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: { ...existing, quantity: nextQty } };
    });
  }

  function handleApplyVoucher(codeRaw?: string) {
    const code = (codeRaw ?? voucherInput).trim().toUpperCase();
    setVoucherInput(code);
    if (!code) {
      setAppliedVoucher("");
      setVoucherMsg("");
      return;
    }
    if (!hasActiveVoucher || code !== card.promoCode.trim().toUpperCase()) {
      setAppliedVoucher("");
      setVoucherMsg("Kode voucher tidak valid.");
      return;
    }
    if ((card.promoMinOrder || 0) > 0 && cartTotal < (card.promoMinOrder || 0)) {
      setAppliedVoucher("");
      setVoucherMsg(`Minimal belanja ${formatRupiah(card.promoMinOrder || 0)} untuk voucher ini.`);
      return;
    }
    setAppliedVoucher(code);
    setVoucherMsg(`Voucher ${code} berhasil diterapkan!`);
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (cartEntries.length === 0) return;
    setSubmittingOrder(true);
    setOrderError("");
    try {
      const res = await fetch(`/api/cards/${encodeURIComponent(card.slug)}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          orderType,
          tableNumber:
            card.enableTableNumber && orderType === "DINE_IN" ? tableNumber.trim() : "",
          notes: orderNotes.trim(),
          promoCode: voucherValid ? appliedVoucher : "",
          paymentMethod,
          items: cartEntries.map((entry) => ({
            productId: entry.product.id,
            quantity: entry.quantity,
            variantOptionIds: entry.optionIds,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || "Gagal membuat pesanan");
        setSubmittingOrder(false);
        return;
      }
      saveRecentOrder({
        orderCode: data.order.orderCode,
        slug: card.slug,
        businessName: card.businessName,
        totalAmount: data.order.totalAmount,
      });
      setCart({});
      setShowCheckout(false);
      router.push(`/order/${data.order.orderCode}`);
    } catch {
      setOrderError("Gagal terhubung ke server");
      setSubmittingOrder(false);
    }
  }

  useEffect(() => {
    fetch(`/api/cards/${encodeURIComponent(card.slug)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "view" }),
    }).catch(() => {});
  }, [card.slug]);

  useEffect(() => {
    if (!card.showHours) return;
    const now = new Date();
    const dayStr = String(now.getDay());
    const days = (card.openDays || "").split(",").map((d) => d.trim());
    if (!days.includes(dayStr)) {
      setIsOpenNow(false);
      return;
    }
    const [oh, om] = (card.openTime || "09:00").split(":").map(Number);
    const [ch, cm] = (card.closeTime || "21:00").split(":").map(Number);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const openMins = (oh || 0) * 60 + (om || 0);
    const closeMins = (ch || 0) * 60 + (cm || 0);
    if (closeMins >= openMins) {
      setIsOpenNow(nowMins >= openMins && nowMins <= closeMins);
    } else {
      // Overnight hours (e.g. 18:00 - 02:00)
      setIsOpenNow(nowMins >= openMins || nowMins <= closeMins);
    }
  }, [card.showHours, card.openDays, card.openTime, card.closeTime]);

  function trackClick(type: "review" | "whatsapp" | "social" | "maps") {
    fetch(`/api/cards/${encodeURIComponent(card.slug)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    }).catch(() => {});
  }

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

  function handleReviewClick() {
    fetch(`/api/cards/${encodeURIComponent(card.slug)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "review" }),
    }).catch(() => {});
  }

  return (
    <div
      className={`min-h-screen px-4 py-6 sm:py-10 ${pageBg} ${
        card.enableOrdering && cartCount > 0 ? "pb-24" : ""
      }`}
    >
      <div className="mx-auto w-full max-w-md space-y-4">
        <RecentOrderBanner slug={card.slug} />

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
            {card.showHours && isOpenNow !== null && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold shadow-2xs bg-white/90 text-slate-800 border-slate-200">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isOpenNow ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                  }`}
                />
                <Clock className="h-3 w-3 text-slate-400" />
                <span className={isOpenNow ? "text-emerald-700" : "text-rose-600"}>
                  {isOpenNow ? "Sedang Buka" : "Sedang Tutup"}
                </span>
                <span className="text-slate-400">
                  • {card.openTime}–{card.closeTime}
                </span>
              </div>
            )}
            {card.description && (
              <p className={`mt-2.5 text-xs leading-relaxed ${mutedText}`}>{card.description}</p>
            )}
          </div>
        </div>

        {/* Promo / Voucher Banner (PRO) */}
        {card.showPromo && (card.promoTitle || card.promoText) && (
          <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 p-4 text-amber-950 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
                  <Tag className="h-4 w-4" />
                </div>
                <div>
                  {card.promoTitle && (
                    <h2 className="text-sm font-extrabold leading-snug">{card.promoTitle}</h2>
                  )}
                  {card.promoText && (
                    <p className="mt-0.5 text-xs text-amber-900/80">{card.promoText}</p>
                  )}
                </div>
              </div>
            </div>
            {card.promoCode && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-dashed border-amber-400 bg-white/80 px-3 py-2">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-amber-700">
                    Kode Voucher
                  </span>
                  <span className="font-mono text-sm font-extrabold tracking-wider text-amber-950">
                    {card.promoCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(card.promoCode).catch(() => {});
                    setCopiedPromo(true);
                    setTimeout(() => setCopiedPromo(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                >
                  {copiedPromo ? (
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
            )}
          </div>
        )}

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
            <div className={`grid gap-2.5 ${normalizedWa && card.mapsUrl ? "grid-cols-2" : "grid-cols-1"}`}>
              {normalizedWa && (
                <a
                  href={waBaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackClick("whatsapp")}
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
                  onClick={() => trackClick("maps")}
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

        {/* Wi-Fi Card (Single or Multi Wi-Fi) */}
        {card.showWifi && wifiList.length > 0 && (
          <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600">
                <Wifi className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold">
                  {wifiList.length > 1 ? `Wi-Fi Gratis (${wifiList.length} Jaringan)` : "Wi-Fi Gratis"}
                </h2>
                <p className={`text-xs ${mutedText}`}>
                  Pilih jaringan sesuai area Anda, lalu salin password atau scan QR
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-2.5">
              {wifiList.map((wifi) => {
                const isRevealed = revealedWifiId === wifi.id;
                const isCopied = copiedWifiId === wifi.id;
                return (
                  <div
                    key={wifi.id}
                    className={`rounded-xl border p-3 ${subSurface}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        {wifi.label && (
                          <span
                            className={`mb-0.5 inline-block rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-extrabold ${
                              isDark ? "text-emerald-300" : "text-emerald-700"
                            }`}
                          >
                            {wifi.label}
                          </span>
                        )}
                        <div className="truncate text-sm font-extrabold">{wifi.ssid}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveWifiQr(wifi)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300/80 bg-white/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-white"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR Wi-Fi
                      </button>
                    </div>

                    {wifi.security !== "nopass" && wifi.password ? (
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200/60 pt-2">
                        <div className="min-w-0 flex-1">
                          <span className={`block text-[10px] uppercase tracking-wider ${mutedText}`}>
                            Password
                          </span>
                          <span className="font-mono text-xs font-bold">
                            {isRevealed ? wifi.password : "••••••••••••"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setRevealedWifiId(isRevealed ? null : wifi.id)}
                            className={`rounded-lg p-1.5 ${mutedText} hover:opacity-80`}
                            title={isRevealed ? "Sembunyikan" : "Lihat password"}
                          >
                            {isRevealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(wifi.password);
                              setCopiedWifiId(wifi.id);
                              setTimeout(() => setCopiedWifiId(null), 2000);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            {isCopied ? (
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
                    ) : (
                      <div className={`mt-1.5 text-[11px] ${mutedText}`}>
                        Jaringan terbuka (tanpa password)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Payment: QRIS & Bank Account (PRO) */}
        {card.showPayment && (card.qrisImageUrl || card.bankAccountNumber) && (
          <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">Pembayaran & QRIS</h2>
                  <p className={`text-xs ${mutedText}`}>
                    {card.bankName || "Transfer / Scan QRIS Toko"}
                  </p>
                </div>
              </div>
              {card.qrisImageUrl && (
                <button
                  type="button"
                  onClick={() => setShowQrisModal(true)}
                  className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <QrCode className="h-3.5 w-3.5" /> Lihat QRIS
                </button>
              )}
            </div>

            {card.bankAccountNumber && (
              <div
                className={`mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${subSurface}`}
              >
                <div className="min-w-0 flex-1">
                  <span className={`block text-[10px] uppercase tracking-wider ${mutedText}`}>
                    {card.bankName || "Rekening"}
                    {card.bankAccountHolder ? ` • a.n. ${card.bankAccountHolder}` : ""}
                  </span>
                  <span className="font-mono text-sm font-bold">{card.bankAccountNumber}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(card.bankAccountNumber).catch(() => {});
                    setCopiedBank(true);
                    setTimeout(() => setCopiedBank(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {copiedBank ? (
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
            )}
          </div>
        )}

        {/* Loyalty Stamp Card (BUSINESS) */}
        {card.enableLoyalty && (
          <LoyaltyCardWidget
            slug={card.slug}
            target={card.loyaltyTarget || 10}
            reward={card.loyaltyReward || "Gratis 1 Menu Pilihan"}
            minOrder={card.loyaltyMinOrder || 0}
            cardSurface={cardSurface}
            subSurface={subSurface}
            mutedText={mutedText}
          />
        )}

        {/* Pesan Antar Online (GoFood, GrabFood, ShopeeFood) */}
        {card.showSocials &&
          card.socials.some((item) => DELIVERY_PLATFORMS.has(item.platform)) && (
            <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold">Pesan Antar Online</h2>
                <span className={`text-[11px] font-medium ${mutedText}`}>Tersedia di aplikasi</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {card.socials
                  .filter((item) => DELIVERY_PLATFORMS.has(item.platform))
                  .map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackClick("social")}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition hover:opacity-90 ${subSurface}`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <SocialIcon platform={item.platform} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">
                            {getPlatformConfig(item.platform).name}
                          </div>
                          <div className={`truncate text-[10px] ${mutedText}`}>{item.label}</div>
                        </div>
                      </div>
                      <ExternalLink className={`h-3.5 w-3.5 shrink-0 ${mutedText}`} />
                    </a>
                  ))}
              </div>
            </div>
          )}

        {/* Social Links */}
        {card.showSocials &&
          card.socials.some((item) => !DELIVERY_PLATFORMS.has(item.platform)) && (
            <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
              <h2 className="mb-3 text-sm font-bold">Sosial Media & Tautan</h2>
              <div className="space-y-2">
                {card.socials
                  .filter((item) => !DELIVERY_PLATFORMS.has(item.platform))
                  .map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackClick("social")}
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
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" /> Favorit
                        </span>
                      )}
                    </div>
                    {prod.description && (
                      <p className={`mt-1 line-clamp-2 text-xs ${mutedText}`}>{prod.description}</p>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-extrabold" style={{ color: card.accentColor }}>
                          {prod.price > 0 ? formatRupiah(prod.price) : "Hubungi Kami"}
                        </span>
                        {prod.isAvailable && prod.stock !== 0 && (
                          <span
                            className={`rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold ${
                              isDark ? "text-emerald-300" : "text-emerald-700"
                            }`}
                          >
                            {prod.stock === null || prod.stock === undefined
                              ? "Stok Ready"
                              : `Sisa ${prod.stock}`}
                          </span>
                        )}
                      </div>

                      {!prod.isAvailable || prod.stock === 0 ? (
                        <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          Habis
                        </span>
                      ) : card.enableOrdering && prod.price > 0 ? (
                        (prod.variants?.length || 0) > 0 ? (
                          <button
                            type="button"
                            onClick={() => setVariantTarget(prod)}
                            style={{ backgroundColor: card.accentColor }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-90"
                          >
                            <Plus className="h-3 w-3" />
                            {(productQtyMap[prod.id] || 0) > 0
                              ? `Varian (${productQtyMap[prod.id]})`
                              : "Pilih Varian"}
                          </button>
                        ) : (productQtyMap[prod.id] || 0) > 0 ? (
                          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-900 p-0.5 text-white">
                            <button
                              type="button"
                              aria-label="Kurangi jumlah"
                              onClick={() => addLine(prod.id, [], -1)}
                              className="flex h-7 w-7 items-center justify-center rounded hover:bg-white/20"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-5 text-center text-xs font-bold">
                              {productQtyMap[prod.id]}
                            </span>
                            <button
                              type="button"
                              aria-label="Tambah jumlah"
                              onClick={() => addLine(prod.id, [], 1)}
                              className="flex h-7 w-7 items-center justify-center rounded hover:bg-white/20"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addLine(prod.id, [], 1)}
                            style={{ backgroundColor: card.accentColor }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-90"
                          >
                            <Plus className="h-3 w-3" /> Tambah
                          </button>
                        )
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
        {!card.hideBranding && (
          <footer className={`pt-2 pb-16 text-center text-[11px] ${mutedText}`}>
            Powered by{" "}
            <a
              href={getAppBaseUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold underline-offset-2 hover:underline"
            >
              TapTic
            </a>{" "}
            • Smart NFC & QR Hub
          </footer>
        )}
      </div>

      {/* Floating Cart Bar (PRO Ordering) */}
      {card.enableOrdering && cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 px-4">
          <button
            type="button"
            onClick={() => setShowCheckout(true)}
            style={{ backgroundColor: card.accentColor }}
            className="mx-auto flex w-full max-w-md items-center justify-between rounded-2xl px-4 py-3.5 text-white shadow-xl transition hover:opacity-95"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                <ShoppingCart className="h-4 w-4" />
              </span>
              <div className="text-left">
                <div className="text-xs font-extrabold">{cartCount} Item di Keranjang</div>
                <div className="text-[11px] opacity-90">{formatRupiah(cartTotal)}</div>
              </div>
            </div>
            <span className="rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-slate-900">
              Pesan Sekarang
            </span>
          </button>
        </div>
      )}

      {/* Checkout Modal (PRO Ordering) */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/70 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold">Konfirmasi Pesanan</h3>
                <p className="text-xs text-slate-500">{card.businessName}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckout(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cart Items Summary */}
            <div className="my-3 space-y-2 rounded-2xl bg-slate-50 p-3 text-xs">
              {cartEntries.map((entry) => (
                <div key={entry.key} className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-bold">{entry.quantity}x</span> {entry.product.name}
                    {entry.suffix && (
                      <span className="text-slate-500">{entry.suffix}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{formatRupiah(entry.subtotal)}</span>
                    <button
                      type="button"
                      onClick={() => updateLineQty(entry.key, -1)}
                      className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => updateLineQty(entry.key, 1)}
                      className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              {hasActiveVoucher && (
                <div className="border-t border-slate-200 pt-2">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                      placeholder={`Kode voucher (${card.promoCode})`}
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs uppercase outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyVoucher()}
                      className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                    >
                      Pakai
                    </button>
                  </div>
                  {!voucherValid && (
                    <button
                      type="button"
                      onClick={() => handleApplyVoucher(card.promoCode)}
                      className="mt-1 text-[11px] font-semibold text-amber-700 hover:underline"
                    >
                      Gunakan voucher: {card.promoCode}
                    </button>
                  )}
                  {voucherMsg && (
                    <p
                      className={`mt-1 text-[11px] font-semibold ${
                        voucherValid ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {voucherMsg}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1 border-t border-slate-200 pt-2 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold">{formatRupiah(cartTotals.subtotal)}</span>
                </div>
                {cartTotals.discount > 0 && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>Diskon Voucher ({appliedVoucher})</span>
                    <span className="font-bold">-{formatRupiah(cartTotals.discount)}</span>
                  </div>
                )}
                {cartTotals.service > 0 && (
                  <div className="flex items-center justify-between">
                    <span>Biaya Layanan ({card.serviceChargePercent}%)</span>
                    <span className="font-semibold">{formatRupiah(cartTotals.service)}</span>
                  </div>
                )}
                {cartTotals.tax > 0 && (
                  <div className="flex items-center justify-between">
                    <span>Pajak / PPN ({card.taxPercent}%)</span>
                    <span className="font-semibold">{formatRupiah(cartTotals.tax)}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm font-extrabold">
                <span>Total Bayar</span>
                <span style={{ color: card.accentColor }}>{formatRupiah(cartTotals.total)}</span>
              </div>
              {(cartTotals.service > 0 || cartTotals.tax > 0) && (
                <p className="text-[10px] leading-relaxed text-slate-500">
                  Harga menu di atas belum termasuk pajak &amp; biaya layanan. Rincian lengkap tertera
                  di struk sesuai ketentuan {card.businessName || "usaha"}.
                </p>
              )}
            </div>

            {orderError && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {orderError}
              </div>
            )}

            <form onSubmit={handleSubmitOrder} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Pemesan *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Masukkan nama Anda"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tipe Pesanan *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderType("DINE_IN")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                      orderType === "DINE_IN"
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Utensils className="h-3.5 w-3.5" />
                    Makan di Tempat
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType("TAKEAWAY")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                      orderType === "TAKEAWAY"
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Bawa Pulang
                  </button>
                </div>
              </div>

              <div className={card.enableTableNumber && orderType === "DINE_IN" ? "grid grid-cols-2 gap-2.5" : ""}>
                {card.enableTableNumber && orderType === "DINE_IN" && (
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                      <Utensils className="h-3 w-3" /> No. Meja
                    </label>
                    <select
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="">Pilih Meja (Opsional)</option>
                      {Array.from({ length: Math.min(card.tableCount || 10, 100) }, (_, i) => i + 1).map(
                        (num) => (
                          <option key={num} value={String(num)}>
                            Meja {num}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    No. WhatsApp (Opsional)
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812xxxx"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email untuk Struk Digital (Opsional)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Misal: Es sedikit, pedas sedang..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(card.hasDynamicQris || card.qrisImageUrl) && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("QRIS")}
                      className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                        paymentMethod === "QRIS"
                          ? "border-blue-600 bg-blue-50 text-blue-800"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {card.hasDynamicQris ? "QRIS Dinamis" : "QRIS Toko"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CASH")}
                    className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                      paymentMethod === "CASH"
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    Bayar di Kasir
                  </button>
                </div>
                {paymentMethod === "QRIS" && card.enableUniqueCode && (
                  <p className="mt-2 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2 text-[11px] leading-relaxed text-blue-800">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <span>
                      <strong>Info Pembayaran QRIS:</strong> Total bayar akan otomatis ditambahkan{" "}
                      <strong>kode unik acak Rp 1–99</strong> (biaya verifikasi sistem) agar kasir
                      dapat langsung mengenali pesanan Anda secara akurat saat antrean ramai.
                    </span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submittingOrder}
                style={{ backgroundColor: card.accentColor }}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                {submittingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
                {submittingOrder ? "Memproses Pesanan..." : "Buat Pesanan & Bayar"}
              </button>
            </form>
          </div>
        </div>
      )}

      {activeWifiQr && (
        <QrModal
          title={`Wi-Fi${activeWifiQr.label ? ` (${activeWifiQr.label})` : ""}: ${activeWifiQr.ssid}`}
          subtitle="Scan QR ini menggunakan kamera HP untuk terhubung ke Wi-Fi"
          value={buildWifiQrPayload(
            activeWifiQr.ssid,
            activeWifiQr.password,
            activeWifiQr.security
          )}
          onClose={() => setActiveWifiQr(null)}
        />
      )}

      {showQrisModal && card.qrisImageUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">QRIS {card.businessName}</h3>
                <p className="text-xs text-slate-500">Scan QRIS menggunakan aplikasi pembayaran Anda</p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal QRIS"
                onClick={() => setShowQrisModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex justify-center rounded-xl border border-slate-200 bg-slate-50 p-3">
              <img
                src={card.qrisImageUrl}
                alt={`QRIS ${card.businessName}`}
                className="max-h-96 w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {variantTarget && (
        <VariantPickerModal
          productName={variantTarget.name}
          basePrice={variantTarget.price}
          groups={variantTarget.variants || []}
          onClose={() => setVariantTarget(null)}
          onConfirm={(optionIds) => {
            addLine(variantTarget.id, optionIds, 1);
            setVariantTarget(null);
          }}
        />
      )}
    </div>
  );
}
