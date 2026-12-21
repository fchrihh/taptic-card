"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Star,
  Wifi,
  Copy,
  Check,
  QrCode,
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
  ChevronDown,
  BookOpen,
  Info,
  Menu,
  Play,
  Send,
} from "lucide-react";
import SiteIcon from "./SiteIcon";
import type { PublicCardData } from "@/components/PublicCardView";
import type { WifiNetworkItem } from "@/lib/wifi";
import {
  DEFAULT_FOOTER,
  DEFAULT_NAVBAR,
  type BlogPostItem,
  type WebsiteConfig,
} from "@/lib/website";
import { THEME_PRESETS, isHexColorDark } from "@/lib/website";
import { buildWifiQrPayload, formatRupiah, getAppBaseUrl, normalizeWhatsApp } from "@/lib/utils";
import { calcTotals } from "@/lib/pos";
import { saveRecentOrder } from "@/lib/recent-orders";
import { buildCartLineKey, resolveSelectedVariants } from "@/lib/variants";
import QrModal from "@/components/QrModal";
import RecentOrderBanner from "@/components/RecentOrderBanner";
import { DELIVERY_PLATFORMS, getPlatformConfig } from "@/lib/socials";
import SocialIcon from "@/components/SocialIcon";
import VariantPickerModal from "@/components/VariantPickerModal";
import LoyaltyCardWidget from "@/components/LoyaltyCardWidget";

function extractYouTubeId(raw: string): string {
  const url = (raw || "").trim();
  if (!url) return "";
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : "";
}

export default function WebsiteRenderer({
  card,
  config,
  previewMode = false,
  selectedBlockId = null,
  onSelectBlock,
}: {
  card: PublicCardData;
  config: WebsiteConfig;
  previewMode?: boolean;
  selectedBlockId?: string | null;
  onSelectBlock?: (blockId: string) => void;
}) {
  const router = useRouter();
  const preset = THEME_PRESETS[config.preset] || THEME_PRESETS.clean;
  const primary = config.primaryColor || preset.primaryColor;
  const bgColor = config.bgColor || preset.bgColor;
  const isDark = isHexColorDark(bgColor, preset.isDark);

  const fontClass =
    config.font === "serif"
      ? "font-serif"
      : config.font === "rounded"
        ? "font-sans tracking-normal"
        : "font-sans";

  const btnRadius =
    config.buttonStyle === "pill"
      ? "rounded-full"
      : config.buttonStyle === "sharp"
        ? "rounded-md"
        : "rounded-xl";

  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [activePost, setActivePost] = useState<BlogPostItem | null>(null);
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [activeWifiQr, setActiveWifiQr] = useState<WifiNetworkItem | null>(null);
  const [showQrisModal, setShowQrisModal] = useState(false);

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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isOpenNow, setIsOpenNow] = useState<boolean | null>(null);

  // Cart & Ordering state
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, Record<string, string>>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formSubmitting, setFormSubmitting] = useState<Record<string, boolean>>({});
  const [formSuccess, setFormSuccess] = useState<Record<string, string>>({});

  useEffect(() => {
    if (previewMode) return;
    fetch(`/api/cards/${encodeURIComponent(card.slug)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "view" }),
    }).catch(() => {});
  }, [card.slug, previewMode]);

  useEffect(() => {
    if (!card.showHours) return;
    const now = new Date();
    const days = (card.openDays || "").split(",").map((d) => d.trim());
    if (!days.includes(String(now.getDay()))) {
      setIsOpenNow(false);
      return;
    }
    const [oh, om] = (card.openTime || "09:00").split(":").map(Number);
    const [ch, cm] = (card.closeTime || "21:00").split(":").map(Number);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const openMins = (oh || 0) * 60 + (om || 0);
    const closeMins = (ch || 0) * 60 + (cm || 0);
    setIsOpenNow(
      closeMins >= openMins
        ? nowMins >= openMins && nowMins <= closeMins
        : nowMins >= openMins || nowMins <= closeMins
    );
  }, [card.showHours, card.openDays, card.openTime, card.closeTime]);

  function trackClick(type: "review" | "whatsapp" | "social" | "maps") {
    if (previewMode) return;
    fetch(`/api/cards/${encodeURIComponent(card.slug)}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    }).catch(() => {});
  }

  function copyValue(val: string, key: string) {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  const normalizedWa = normalizeWhatsApp(card.whatsappNumber);
  const waUrl = normalizedWa
    ? `https://wa.me/${normalizedWa}?text=${encodeURIComponent(card.whatsappMessage || "")}`
    : "";

  const categories = useMemo(() => {
    const set = new Set<string>();
    card.products.forEach((p) => set.add(p.category || "Umum"));
    return ["Semua", ...Array.from(set)];
  }, [card.products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "Semua") return card.products;
    return card.products.filter((p) => (p.category || "Umum") === selectedCategory);
  }, [card.products, selectedCategory]);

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
  const cartSubtotal = useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.subtotal, 0),
    [cartEntries]
  );

  const voucherValid =
    hasActiveVoucher &&
    appliedVoucher.trim().toUpperCase() === card.promoCode.trim().toUpperCase() &&
    cartSubtotal >= (card.promoMinOrder || 0);

  const cartTotals = useMemo(
    () =>
      calcTotals(cartSubtotal, {
        discountType: voucherValid ? card.promoDiscountType : "NONE",
        discountValue: voucherValid ? card.promoDiscountValue || 0 : 0,
        servicePercent: card.serviceChargePercent,
        taxPercent: card.taxPercent,
      }),
    [
      cartSubtotal,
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
      const copy = { ...prev };
      if (nextQty === 0) delete copy[key];
      else copy[key] = { productId, optionIds, quantity: nextQty };
      return copy;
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
    if ((card.promoMinOrder || 0) > 0 && cartSubtotal < (card.promoMinOrder || 0)) {
      setAppliedVoucher("");
      setVoucherMsg(`Minimal belanja ${formatRupiah(card.promoMinOrder || 0)} untuk voucher ini.`);
      return;
    }
    setAppliedVoucher(code);
    setVoucherMsg(`Voucher ${code} berhasil diterapkan!`);
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (previewMode || cartEntries.length === 0) return;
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

  const navbarCfg = {
    ...DEFAULT_NAVBAR,
    ...(config.navbar || {}),
    customLinks: Array.isArray(config.navbar?.customLinks)
      ? config.navbar.customLinks
      : DEFAULT_NAVBAR.customLinks,
  };
  const footerCfg = {
    ...DEFAULT_FOOTER,
    ...(config.footer || {}),
    links: Array.isArray(config.footer?.links) ? config.footer.links : DEFAULT_FOOTER.links,
  };

  const visibleBlocks = config.blocks.filter((b) => b.visible);
  const autoNavLinks = visibleBlocks
    .filter((b) => ["about", "pricing", "catalog", "gallery", "blog", "contact"].includes(b.type))
    .map((b) => ({
      href: `#${b.type}`,
      label:
        b.type === "about"
          ? "Tentang"
          : b.type === "pricing"
            ? "Paket"
            : b.type === "catalog"
              ? "Katalog"
              : b.type === "gallery"
                ? "Galeri"
                : b.type === "blog"
                  ? "Artikel"
                  : "Kontak",
    }));

  const navLinks =
    navbarCfg.linksMode === "custom"
      ? navbarCfg.customLinks
          .filter((l) => l.label.trim())
          .map((l) => ({ href: l.url.trim() || "#", label: l.label.trim() }))
      : autoNavLinks;

  const navIsDark =
    navbarCfg.style === "dark" ? true : navbarCfg.style === "light" ? false : isDark;
  const footerIsDark =
    footerCfg.style === "dark" ? true : footerCfg.style === "light" ? false : isDark;
  const navBrandTitle = navbarCfg.brandText.trim() || card.businessName || "Website Usaha";

  const textMain = isDark ? "text-slate-100" : "text-slate-900";
  const textMuted = isDark ? "text-slate-400" : "text-slate-600";
  const cardBg = isDark
    ? "bg-slate-900/90 border-slate-800 text-slate-100"
    : "bg-white border-slate-200/80 text-slate-900";
  const subtleBg = isDark ? "bg-slate-800/80 border-slate-700" : "bg-slate-50 border-slate-200";
  const tintedSectionClass = isDark
    ? "border-y border-slate-800/80 bg-white/[0.025]"
    : "border-y border-slate-200/70 bg-slate-900/[0.025]";

  const googleFontHref =
    config.font === "serif"
      ? "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
      : config.font === "rounded"
        ? "https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap"
        : "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

  const activeFontFamily =
    config.font === "serif"
      ? '"Playfair Display", Georgia, serif'
      : config.font === "rounded"
        ? '"Outfit", system-ui, sans-serif'
        : '"Plus Jakarta Sans", system-ui, sans-serif';

  return (
    <div
      className={`@container min-h-screen ${fontClass} ${textMain}`}
      style={{ backgroundColor: bgColor, fontFamily: activeFontFamily }}
    >
      <link rel="stylesheet" href={googleFontHref} />
      {/* Top Navbar */}
      {navbarCfg.visible && (
        <header
          data-block-id="__navbar__"
          onClick={
            previewMode && onSelectBlock
              ? (e) => {
                  e.preventDefault();
                  onSelectBlock("__navbar__");
                }
              : undefined
          }
          className={`${navbarCfg.sticky ? "sticky top-0 z-30" : "relative z-20"} border-b backdrop-blur transition-shadow ${
            navIsDark
              ? "border-slate-800 bg-slate-950/90 text-slate-100"
              : "border-slate-200/80 bg-white/90 text-slate-900"
          } ${
            previewMode
              ? selectedBlockId === "__navbar__"
                ? "cursor-pointer ring-2 ring-blue-500 ring-inset"
                : "cursor-pointer hover:ring-1 hover:ring-blue-400/60 hover:ring-inset"
              : ""
          }`}
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 @sm:px-6">
            <a href="#" className="flex min-w-0 items-center gap-2.5">
              {navbarCfg.showLogo &&
                (card.logoUrl ? (
                  <img
                    src={card.logoUrl}
                    alt={navBrandTitle}
                    className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-xs"
                  />
                ) : (
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: primary }}
                  >
                    <Store className="h-5 w-5" />
                  </span>
                ))}
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold leading-tight">
                  {navBrandTitle}
                </div>
                {navbarCfg.showHours && card.showHours && isOpenNow !== null && (
                  <div className="flex items-center gap-1 text-[10px] font-bold">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isOpenNow ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                    />
                    <span className={isOpenNow ? "text-emerald-600" : "text-rose-500"}>
                      {isOpenNow ? "Buka" : "Tutup"} • {card.openTime}–{card.closeTime}
                    </span>
                  </div>
                )}
              </div>
            </a>

            <nav className="hidden items-center gap-5 text-xs font-semibold @md:flex">
              {navLinks.map((n, idx) => (
                <a
                  key={`${n.href}-${idx}`}
                  href={n.href}
                  className={`${
                    navIsDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                  } transition`}
                >
                  {n.label}
                </a>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              {config.navCtaText && (
                <a
                  href={config.navCtaUrl || "#contact"}
                  style={{ backgroundColor: primary }}
                  className={`shrink-0 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90 ${btnRadius}`}
                >
                  {config.navCtaText}
                </a>
              )}
              {navLinks.length > 0 && (
                <button
                  type="button"
                  aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMobileMenuOpen((v) => !v);
                  }}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border @md:hidden ${
                    navIsDark
                      ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                      : "border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
          {mobileMenuOpen && navLinks.length > 0 && (
            <nav
              className={`border-t px-4 py-2.5 @md:hidden ${
                navIsDark ? "border-slate-800 bg-slate-950" : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex flex-wrap gap-1.5">
                {navLinks.map((n, idx) => (
                  <a
                    key={`${n.href}-${idx}`}
                    href={n.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      navIsDark
                        ? "text-slate-200 hover:bg-slate-800"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {n.label}
                  </a>
                ))}
              </div>
            </nav>
          )}
        </header>
      )}

      {!previewMode && (
        <div className="mx-auto max-w-5xl px-4 pt-3 sm:px-6">
          <RecentOrderBanner slug={card.slug} />
        </div>
      )}

      {/* Optional Promo Strip from Card */}
      {config.showPromoStrip !== false && card.showPromo && (card.promoTitle || card.promoText) && (
        <div className="border-b border-amber-300 bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-center text-xs font-bold text-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-2">
            <Tag className="h-3.5 w-3.5" />
            <span>{card.promoTitle}</span>
            {card.promoText && <span className="font-normal opacity-95">— {card.promoText}</span>}
            {card.promoCode && (
              <button
                type="button"
                onClick={() => copyValue(card.promoCode, "promo")}
                className="rounded-md bg-white/20 px-2 py-0.5 font-mono text-[11px] font-extrabold hover:bg-white/30"
              >
                {copiedKey === "promo" ? "Disalin ✓" : `Kode: ${card.promoCode}`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Render Website Blocks */}
      <main className="pb-20">
        {visibleBlocks.map((block) => {
          const isSelected = previewMode && selectedBlockId === block.id;
          const blockSurfaceClass = block.surface === "tinted" ? tintedSectionClass : "";
          const blockPadClass =
            block.padding === "compact"
              ? "py-2"
              : block.padding === "spacious"
                ? "py-8"
                : "";
          const previewRing = `${blockSurfaceClass} ${blockPadClass} ${
            previewMode
              ? `cursor-pointer transition-shadow ${
                  isSelected
                    ? "ring-2 ring-blue-500 ring-inset"
                    : "hover:ring-1 hover:ring-blue-400/60 hover:ring-inset"
                }`
              : ""
          }`;
          const selectProps = previewMode && onSelectBlock
            ? {
                "data-block-id": block.id,
                onClick: () => onSelectBlock(block.id),
              }
            : {};

          /* 1. HERO */
          if (block.type === "hero") {
            if (block.layout === "overlay") {
              const overlayBg = block.imageUrl
                ? {
                    backgroundImage: `linear-gradient(rgba(15,23,42,0.70), rgba(15,23,42,0.82)), url(${block.imageUrl})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }
                : {
                    backgroundImage: `radial-gradient(circle at 20% 20%, ${primary}55 0%, transparent 55%), linear-gradient(135deg, #090d16 0%, #111827 60%, #1e293b 100%)`,
                  };
              return (
                <section
                  key={block.id}
                  {...selectProps}
                  className={`relative overflow-hidden px-4 py-16 text-white @sm:py-24 ${previewRing}`}
                  style={overlayBg}
                >
                  <div className="mx-auto max-w-3xl text-center">
                    {block.badge && (
                      <span className="mb-4 inline-block rounded-full border border-white/20 bg-white/15 px-3.5 py-1 text-xs font-bold backdrop-blur">
                        {block.badge}
                      </span>
                    )}
                    <h1 className="text-3xl font-extrabold tracking-tight @sm:text-5xl">
                      {block.title}
                    </h1>
                    {block.subtitle && (
                      <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-200 @sm:text-base">
                        {block.subtitle}
                      </p>
                    )}
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      {block.primaryBtnText && (
                        <a
                          href={block.primaryBtnUrl || "#catalog"}
                          style={{ backgroundColor: primary }}
                          className={`px-6 py-3 text-sm font-bold text-white shadow-md hover:opacity-95 ${btnRadius}`}
                        >
                          {block.primaryBtnText}
                        </a>
                      )}
                      {block.secondaryBtnText && (
                        <a
                          href={block.secondaryBtnUrl || "#contact"}
                          className={`border border-white/40 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur hover:bg-white/20 ${btnRadius}`}
                        >
                          {block.secondaryBtnText}
                        </a>
                      )}
                    </div>
                  </div>
                </section>
              );
            }

            if (block.layout === "split") {
              return (
                <section
                  key={block.id}
                  {...selectProps}
                  className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 @sm:py-16 ${previewRing}`}
                >
                  <div className="grid items-center gap-8 @md:grid-cols-2">
                    <div>
                      {block.badge && (
                        <span
                          className="mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold text-white"
                          style={{ backgroundColor: primary }}
                        >
                          {block.badge}
                        </span>
                      )}
                      <h1 className="text-3xl font-extrabold tracking-tight @sm:text-4xl">
                        {block.title}
                      </h1>
                      {block.subtitle && (
                        <p className={`mt-3 text-sm leading-relaxed @sm:text-base ${textMuted}`}>
                          {block.subtitle}
                        </p>
                      )}
                      <div className="mt-6 flex flex-wrap gap-3">
                        {block.primaryBtnText && (
                          <a
                            href={block.primaryBtnUrl || "#catalog"}
                            style={{ backgroundColor: primary }}
                            className={`px-5 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 ${btnRadius}`}
                          >
                            {block.primaryBtnText}
                          </a>
                        )}
                        {block.secondaryBtnText && (
                          <a
                            href={block.secondaryBtnUrl || "#contact"}
                            className={`border px-5 py-3 text-sm font-bold ${cardBg} ${btnRadius}`}
                          >
                            {block.secondaryBtnText}
                          </a>
                        )}
                      </div>
                    </div>
                    <div className={`overflow-hidden rounded-3xl border shadow-md ${cardBg}`}>
                      {block.imageUrl ? (
                        <img
                          src={block.imageUrl}
                          alt={block.title}
                          className="h-64 w-full object-cover @sm:h-80"
                        />
                      ) : card.logoUrl ? (
                        <div
                          className="flex h-60 flex-col items-center justify-center gap-3 p-6 text-white"
                          style={{
                            backgroundImage: `linear-gradient(135deg, ${primary} 0%, #0f172a 100%)`,
                          }}
                        >
                          <img
                            src={card.logoUrl}
                            alt={card.businessName}
                            className="h-24 w-24 rounded-2xl bg-white/95 object-contain p-2 shadow-lg"
                          />
                          <span className="text-xs font-bold tracking-wide opacity-90">
                            {card.businessName}
                          </span>
                        </div>
                      ) : (
                        <div
                          className="flex h-60 items-center justify-center text-white/90"
                          style={{
                            backgroundImage: `linear-gradient(135deg, ${primary} 0%, #0f172a 100%)`,
                          }}
                        >
                          <Store className="h-16 w-16 opacity-75" />
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              );
            }

            // Center layout
            return (
              <section
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-4xl px-4 py-12 text-center @sm:px-6 @sm:py-20 ${previewRing}`}
              >
                {block.badge && (
                  <span
                    className="mb-4 inline-block rounded-full px-3.5 py-1 text-xs font-bold text-white"
                    style={{ backgroundColor: primary }}
                  >
                    {block.badge}
                  </span>
                )}
                <h1 className="text-3xl font-extrabold tracking-tight @sm:text-5xl">{block.title}</h1>
                {block.subtitle && (
                  <p className={`mx-auto mt-4 max-w-2xl text-sm leading-relaxed @sm:text-lg ${textMuted}`}>
                    {block.subtitle}
                  </p>
                )}
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  {block.primaryBtnText && (
                    <a
                      href={block.primaryBtnUrl || "#catalog"}
                      style={{ backgroundColor: primary }}
                      className={`px-6 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 ${btnRadius}`}
                    >
                      {block.primaryBtnText}
                    </a>
                  )}
                  {block.secondaryBtnText && (
                    <a
                      href={block.secondaryBtnUrl || "#contact"}
                      className={`border px-6 py-3 text-sm font-bold ${cardBg} ${btnRadius}`}
                    >
                      {block.secondaryBtnText}
                    </a>
                  )}
                </div>
                {block.imageUrl && (
                  <div className="mt-10 overflow-hidden rounded-3xl border border-slate-200/50 shadow-lg">
                    <img
                      src={block.imageUrl}
                      alt={block.title}
                      className="max-h-[420px] w-full object-cover"
                    />
                  </div>
                )}
              </section>
            );
          }

          /* 2. ABOUT */
          if (block.type === "about") {
            return (
              <section
                id="about"
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <div
                  className={`grid items-center gap-8 rounded-3xl border p-6 shadow-xs @sm:p-10 @md:grid-cols-2 ${cardBg}`}
                >
                  <div className={block.imageSide === "left" ? "@md:order-2" : ""}>
                    <h2 className="text-2xl font-extrabold @sm:text-3xl">{block.title}</h2>
                    <p className={`mt-4 whitespace-pre-line text-sm leading-relaxed ${textMuted}`}>
                      {block.body}
                    </p>
                  </div>
                  <div className={block.imageSide === "left" ? "@md:order-1" : ""}>
                    {block.imageUrl ? (
                      <img
                        src={block.imageUrl}
                        alt={block.title}
                        className="h-64 w-full rounded-2xl object-cover shadow-sm"
                      />
                    ) : (
                      <div
                        className={`flex h-56 items-center justify-center rounded-2xl border ${subtleBg}`}
                      >
                        <Store className="h-12 w-12 opacity-30" />
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          /* 3. FEATURES */
          if (block.type === "features") {
            return (
              <section
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <div className="mb-8 text-center">
                  <h2 className="text-2xl font-extrabold @sm:text-3xl">{block.title}</h2>
                  {block.subtitle && <p className={`mt-1.5 text-sm ${textMuted}`}>{block.subtitle}</p>}
                </div>
                <div className="grid gap-4 @sm:grid-cols-2 @lg:grid-cols-3">
                  {block.items.map((item, idx) => (
                    <div key={idx} className={`rounded-2xl border p-5 shadow-xs ${cardBg}`}>
                      <div
                        className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl"
                        style={{ backgroundColor: `${primary}1a`, color: primary }}
                      >
                        <SiteIcon name={item.icon || "star"} className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-bold">{item.title}</h3>
                      <p className={`mt-1.5 text-xs leading-relaxed ${textMuted}`}>{item.desc}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          /* 1B. STATS / TRUST NUMBERS */
          if (block.type === "stats") {
            const statItems = Array.isArray(block.items) ? block.items : [];
            return (
              <section
                key={block.id}
                {...selectProps}
                className={`${block.surface === "tinted" ? tintedSectionClass : ""} ${previewRing}`}
              >
                <div className="mx-auto max-w-5xl px-4 py-8 @sm:px-6 @sm:py-10">
                  {block.title && (
                    <h2 className="mb-6 text-center text-lg font-extrabold tracking-tight @sm:text-xl">
                      {block.title}
                    </h2>
                  )}
                  <div className="grid grid-cols-2 gap-3 @md:grid-cols-4 @sm:gap-4">
                    {statItems.map((st, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl border px-4 py-4 text-center ${cardBg}`}
                      >
                        <div
                          className="text-2xl font-black tracking-tight tabular-nums @sm:text-3xl"
                          style={{ color: primary }}
                        >
                          {st.value}
                        </div>
                        <div className="mt-1 text-xs font-bold">{st.label}</div>
                        {st.note && (
                          <div className={`mt-0.5 text-[11px] ${textMuted}`}>{st.note}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          /* 1C. PRICING / PRICELIST TABLE */
          if (block.type === "pricing") {
            const tiers = Array.isArray(block.tiers) ? block.tiers : [];
            return (
              <section
                id="pricing"
                key={block.id}
                {...selectProps}
                className={`${block.surface === "tinted" ? tintedSectionClass : ""} ${previewRing}`}
              >
                <div className="mx-auto max-w-5xl px-4 py-12 @sm:px-6 @sm:py-16">
                  <div className="mb-8 text-center">
                    <h2 className="text-2xl font-extrabold tracking-tight @sm:text-3xl">
                      {block.title}
                    </h2>
                    {block.subtitle && (
                      <p className={`mx-auto mt-2 max-w-xl text-sm ${textMuted}`}>
                        {block.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="grid gap-4 @md:grid-cols-3">
                    {tiers.map((tier, idx) => (
                      <div
                        key={idx}
                        className={`relative flex flex-col justify-between rounded-2xl border p-5 ${cardBg} ${
                          tier.highlight ? "ring-2 shadow-md" : "shadow-xs"
                        }`}
                        style={tier.highlight ? { borderColor: primary } : undefined}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-extrabold">{tier.name}</h3>
                            {tier.highlight && (
                              <span
                                className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                                style={{ backgroundColor: primary }}
                              >
                                Populer
                              </span>
                            )}
                          </div>
                          {tier.description && (
                            <p className={`mt-1.5 text-xs leading-relaxed ${textMuted}`}>
                              {tier.description}
                            </p>
                          )}
                          <div className="mt-4 flex items-baseline gap-1">
                            <span
                              className="text-2xl font-black tracking-tight tabular-nums"
                              style={{ color: tier.highlight ? primary : undefined }}
                            >
                              {tier.price}
                            </span>
                            {tier.period && (
                              <span className={`text-xs ${textMuted}`}>{tier.period}</span>
                            )}
                          </div>
                          {Array.isArray(tier.features) && tier.features.length > 0 && (
                            <ul className="mt-4 space-y-2 border-t border-slate-200/30 pt-4 text-xs">
                              {tier.features.map((feat, fi) => (
                                <li key={fi} className="flex items-start gap-2">
                                  <Check
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                    style={{ color: primary }}
                                  />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        {tier.ctaText && (
                          <a
                            href={tier.ctaUrl || "#contact"}
                            style={tier.highlight ? { backgroundColor: primary } : undefined}
                            className={`mt-6 block w-full py-2.5 text-center text-xs font-bold transition hover:opacity-90 ${btnRadius} ${
                              tier.highlight
                                ? "text-white shadow-xs"
                                : isDark
                                  ? "border border-slate-700 text-slate-100 hover:bg-slate-800"
                                  : "border border-slate-300 text-slate-800 hover:bg-slate-50"
                            }`}
                          >
                            {tier.ctaText}
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          /* 4. CATALOG & ONLINE ORDERING */
          if (block.type === "catalog") {
            return (
              <section
                id="catalog"
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <div className="mb-6 text-center">
                  <h2 className="text-2xl font-extrabold @sm:text-3xl">
                    {block.title || card.catalogTitle}
                  </h2>
                  {block.subtitle && <p className={`mt-1.5 text-sm ${textMuted}`}>{block.subtitle}</p>}
                </div>

                {categories.length > 2 && (
                  <div className="mb-6 flex flex-wrap justify-center gap-2">
                    {categories.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCategory(cat);
                          }}
                          style={active ? { backgroundColor: primary } : undefined}
                          className={`px-4 py-1.5 text-xs font-bold transition ${btnRadius} ${
                            active ? "text-white" : `border ${cardBg}`
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                )}

                {filteredProducts.length === 0 ? (
                  <div className={`rounded-2xl border p-8 text-center text-sm ${cardBg} ${textMuted}`}>
                    Belum ada produk/menu di katalog. Tambahkan produk di Dashboard → tab Katalog.
                  </div>
                ) : (
                  <div className="grid gap-4 @sm:grid-cols-2 @lg:grid-cols-3">
                    {filteredProducts.map((prod) => (
                      <div
                        key={prod.id}
                        className={`flex flex-col overflow-hidden rounded-2xl border shadow-xs ${cardBg} ${
                          !prod.isAvailable ? "opacity-60" : ""
                        }`}
                      >
                        <div className="relative h-44 w-full bg-slate-200/40">
                          {prod.imageUrl ? (
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center opacity-30">
                              <ShoppingBag className="h-10 w-10" />
                            </div>
                          )}
                          {prod.isFeatured && (
                            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-950 shadow-xs">
                              <Star className="h-3 w-3 fill-amber-950" /> Favorit
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <div className="text-[11px] font-semibold uppercase tracking-wide opacity-60">
                            {prod.category}
                          </div>
                          <h3 className="mt-0.5 text-sm font-extrabold">{prod.name}</h3>
                          {prod.description && (
                            <p className={`mt-1 line-clamp-2 flex-1 text-xs ${textMuted}`}>
                              {prod.description}
                            </p>
                          )}
                          <div className="mt-4 flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-extrabold" style={{ color: primary }}>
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
                                  style={{ backgroundColor: primary }}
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
                                  style={{ backgroundColor: primary }}
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 ${btnRadius}`}
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah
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
                                  className={`inline-flex items-center gap-1 bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 ${btnRadius}`}
                                >
                                  <MessageCircle className="h-3.5 w-3.5" /> Pesan
                                </a>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          }

          /* 5. GALLERY */
          if (block.type === "gallery") {
            return (
              <section
                id="gallery"
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <div className="mb-8 text-center">
                  <h2 className="text-2xl font-extrabold @sm:text-3xl">{block.title}</h2>
                  {block.subtitle && <p className={`mt-1.5 text-sm ${textMuted}`}>{block.subtitle}</p>}
                </div>
                {block.items.length === 0 ? (
                  <div className={`rounded-2xl border p-8 text-center text-xs ${cardBg} ${textMuted}`}>
                    Belum ada foto di galeri. Unggah foto produk, suasana, atau portofolio di editor.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 @sm:grid-cols-3">
                    {block.items.map((g, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => g.imageUrl && setZoomImage(g.imageUrl)}
                        className={`group overflow-hidden rounded-2xl border text-left ${cardBg}`}
                      >
                        <div className="aspect-square w-full overflow-hidden bg-slate-200/40">
                          {g.imageUrl && (
                            <img
                              src={g.imageUrl}
                              alt={g.caption || "Galeri"}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          )}
                        </div>
                        {g.caption && (
                          <div className="p-2.5 text-xs font-medium">{g.caption}</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          }

          /* 6. TESTIMONIALS & GOOGLE REVIEW */
          if (block.type === "testimonials") {
            return (
              <section
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <div className="mb-8 text-center">
                  <h2 className="text-2xl font-extrabold @sm:text-3xl">{block.title}</h2>
                  {block.subtitle && <p className={`mt-1.5 text-sm ${textMuted}`}>{block.subtitle}</p>}
                </div>
                <div className="grid gap-4 @sm:grid-cols-2 @lg:grid-cols-3">
                  {block.items.map((t, idx) => (
                    <div key={idx} className={`rounded-2xl border p-5 shadow-xs ${cardBg}`}>
                      <div className="mb-2 flex gap-0.5">
                        {Array.from({ length: Math.min(5, Math.max(1, t.rating || 5)) }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <p className={`text-xs leading-relaxed ${textMuted}`}>&ldquo;{t.text}&rdquo;</p>
                      <div className="mt-4">
                        <div className="text-xs font-extrabold">{t.name}</div>
                        {t.role && <div className={`text-[11px] ${textMuted}`}>{t.role}</div>}
                      </div>
                    </div>
                  ))}
                </div>
                {block.showGoogleReviewBtn && card.googleReviewUrl && (
                  <div className="mt-7 text-center">
                    <a
                      href={card.googleReviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackClick("review")}
                      style={{ backgroundColor: primary }}
                      className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 ${btnRadius}`}
                    >
                      <Star className="h-4 w-4 fill-amber-300 text-amber-300" />
                      {card.googleReviewText || "Beri Kami Ulasan di Google"}
                    </a>
                  </div>
                )}
              </section>
            );
          }

          /* 7. BLOG / ARTICLES */
          if (block.type === "blog") {
            return (
              <section
                id="blog"
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <div className="mb-8 text-center">
                  <h2 className="text-2xl font-extrabold @sm:text-3xl">{block.title}</h2>
                  {block.subtitle && <p className={`mt-1.5 text-sm ${textMuted}`}>{block.subtitle}</p>}
                </div>
                <div className="grid gap-5 @sm:grid-cols-2 @lg:grid-cols-3">
                  {block.posts.map((post) => (
                    <article
                      key={post.id}
                      className={`flex flex-col overflow-hidden rounded-2xl border shadow-xs ${cardBg}`}
                    >
                      {post.imageUrl && (
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          className="h-40 w-full object-cover"
                        />
                      )}
                      <div className="flex flex-1 flex-col p-5">
                        {post.date && (
                          <span className={`text-[11px] font-semibold ${textMuted}`}>{post.date}</span>
                        )}
                        <h3 className="mt-1 text-base font-extrabold leading-snug">{post.title}</h3>
                        <p className={`mt-2 line-clamp-3 flex-1 text-xs leading-relaxed ${textMuted}`}>
                          {post.excerpt || post.content}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePost(post);
                          }}
                          style={{ color: primary }}
                          className="mt-4 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                        >
                          <BookOpen className="h-3.5 w-3.5" /> Baca Selengkapnya
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          }

          /* 8. FAQ */
          if (block.type === "faq") {
            return (
              <section
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-3xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <h2 className="mb-6 text-center text-2xl font-extrabold @sm:text-3xl">{block.title}</h2>
                <div className="space-y-2.5">
                  {block.items.map((item, idx) => {
                    const key = `${block.id}-${idx}`;
                    const open = openFaq === key;
                    return (
                      <div key={key} className={`overflow-hidden rounded-2xl border ${cardBg}`}>
                        <button
                          type="button"
                          onClick={() => setOpenFaq(open ? null : key)}
                          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-bold"
                        >
                          <span>{item.question}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 transition ${open ? "rotate-180" : ""}`}
                          />
                        </button>
                        {open && (
                          <div className={`border-t px-5 py-3.5 text-xs leading-relaxed ${textMuted}`}>
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          }

          /* 8B. EMBED VIDEO YOUTUBE */
          if (block.type === "video") {
            const ytId = extractYouTubeId(block.youtubeUrl);
            return (
              <section
                id="video"
                key={block.id}
                {...selectProps}
                className={`${previewRing}`}
              >
                <div className="mx-auto max-w-4xl px-4 py-12 @sm:px-6">
                  {(block.title || block.subtitle) && (
                    <div className="mb-6 text-center">
                      {block.title && (
                        <h2 className="text-2xl font-extrabold tracking-tight @sm:text-3xl">
                          {block.title}
                        </h2>
                      )}
                      {block.subtitle && (
                        <p className={`mt-1.5 text-sm ${textMuted}`}>{block.subtitle}</p>
                      )}
                    </div>
                  )}
                  {ytId ? (
                    <div className="overflow-hidden rounded-2xl border border-slate-200/30 bg-slate-950 shadow-md">
                      <div className="aspect-video w-full">
                        <iframe
                          src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                          title={block.title || "Video Profil"}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="h-full w-full border-0"
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-6 text-center ${subtleBg}`}
                    >
                      <Play className={`h-8 w-8 ${textMuted}`} />
                      <p className={`text-xs font-semibold ${textMuted}`}>
                        Tempel link YouTube di editor blok Video untuk menampilkan video di sini.
                      </p>
                    </div>
                  )}
                  {block.caption && (
                    <p className={`mt-3 text-center text-xs ${textMuted}`}>{block.caption}</p>
                  )}
                </div>
              </section>
            );
          }

          /* 8C. CUSTOM BOOKING / LEAD FORM */
          if (block.type === "form") {
            const fields = Array.isArray(block.fields) ? block.fields : [];
            const vals = formValues[block.id] || {};
            const errMsg = formErrors[block.id] || "";
            const okMsg = formSuccess[block.id] || "";
            const isSending = Boolean(formSubmitting[block.id]);
            const mode = block.submitMode || "inbox_email";
            return (
              <section
                id="form"
                key={block.id}
                {...selectProps}
                className={`${previewRing}`}
              >
                <div className="mx-auto max-w-2xl px-4 py-12 @sm:px-6">
                  <div className={`rounded-2xl border p-6 shadow-xs @sm:p-8 ${cardBg}`}>
                    <div className="mb-6 text-center">
                      <h2 className="text-xl font-extrabold tracking-tight @sm:text-2xl">
                        {block.title}
                      </h2>
                      {block.subtitle && (
                        <p className={`mt-1.5 text-xs leading-relaxed @sm:text-sm ${textMuted}`}>
                          {block.subtitle}
                        </p>
                      )}
                    </div>
                    {errMsg && (
                      <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                        {errMsg}
                      </div>
                    )}
                    {okMsg && (
                      <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-semibold text-emerald-800">
                        <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{okMsg}</span>
                      </div>
                    )}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (previewMode || isSending) return;
                        for (const f of fields) {
                          if (f.required && !(vals[f.id] || "").trim()) {
                            setFormErrors((prev) => ({
                              ...prev,
                              [block.id]: `Kolom "${f.label}" wajib diisi.`,
                            }));
                            return;
                          }
                        }
                        const entries = fields
                          .map((f) => ({ label: f.label, value: (vals[f.id] || "").trim() }))
                          .filter((x) => x.value.length > 0);
                        if (entries.length === 0) {
                          setFormErrors((prev) => ({
                            ...prev,
                            [block.id]: "Mohon isi minimal satu kolom terlebih dahulu.",
                          }));
                          return;
                        }

                        setFormErrors((prev) => ({ ...prev, [block.id]: "" }));
                        setFormSuccess((prev) => ({ ...prev, [block.id]: "" }));

                        // 1. Save to Dashboard Inbox + Email Owner (unless whatsapp-only mode)
                        if (mode === "inbox_email" || mode === "inbox_wa") {
                          setFormSubmitting((prev) => ({ ...prev, [block.id]: true }));
                          try {
                            const res = await fetch(
                              `/api/cards/${encodeURIComponent(card.slug)}/forms`,
                              {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  formTitle: block.title || "Formulir Website",
                                  entries,
                                }),
                              }
                            );
                            const data = await res.json().catch(() => ({}));
                            if (!res.ok) {
                              setFormErrors((prev) => ({
                                ...prev,
                                [block.id]: data.error || "Gagal mengirim formulir.",
                              }));
                              return;
                            }
                            setFormValues((prev) => ({ ...prev, [block.id]: {} }));
                            setFormSuccess((prev) => ({
                              ...prev,
                              [block.id]:
                                data.message ||
                                "Pesan Anda berhasil dikirim! Tim kami akan segera menghubungi Anda.",
                            }));
                          } catch {
                            setFormErrors((prev) => ({
                              ...prev,
                              [block.id]: "Gagal terhubung ke server. Coba lagi.",
                            }));
                            return;
                          } finally {
                            setFormSubmitting((prev) => ({ ...prev, [block.id]: false }));
                          }
                        }

                        // 2. Open WhatsApp when mode is whatsapp or inbox_wa
                        if (mode === "whatsapp" || mode === "inbox_wa") {
                          if (!normalizedWa) {
                            if (mode === "whatsapp") {
                              setFormErrors((prev) => ({
                                ...prev,
                                [block.id]: "Nomor WhatsApp usaha belum diatur oleh pemilik.",
                              }));
                            }
                            return;
                          }
                          const lines = [
                            `Halo *${card.businessName || "Admin"}*, saya mengisi formulir *${block.title}*:`,
                            "",
                            ...entries.map((ent) => `• *${ent.label}:* ${ent.value}`),
                          ];
                          trackClick("whatsapp");
                          window.open(
                            `https://wa.me/${normalizedWa}?text=${encodeURIComponent(lines.join("\n"))}`,
                            "_blank",
                            "noopener,noreferrer"
                          );
                        }
                      }}
                      className="space-y-3.5"
                    >
                      {fields.map((f) => {
                        const fieldVal = vals[f.id] || "";
                        const onFieldChange = (nextVal: string) => {
                          setFormValues((prev) => ({
                            ...prev,
                            [block.id]: { ...(prev[block.id] || {}), [f.id]: nextVal },
                          }));
                        };
                        const inputCls = `w-full rounded-xl border px-3 py-2.5 text-xs outline-none focus:border-blue-500 ${
                          isDark
                            ? "border-slate-700 bg-slate-800 text-white placeholder:text-slate-400"
                            : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                        }`;
                        return (
                          <div key={f.id}>
                            <label className="mb-1 block text-xs font-bold">
                              {f.label}
                              {f.required && <span className="ml-0.5 text-red-500">*</span>}
                            </label>
                            {f.type === "textarea" ? (
                              <textarea
                                rows={3}
                                value={fieldVal}
                                onChange={(e) => onFieldChange(e.target.value)}
                                placeholder={f.placeholder}
                                className={inputCls}
                              />
                            ) : f.type === "select" ? (
                              <select
                                value={fieldVal}
                                onChange={(e) => onFieldChange(e.target.value)}
                                className={inputCls}
                              >
                                <option value="">{f.placeholder || "Pilih salah satu..."}</option>
                                {(f.options || "")
                                  .split(",")
                                  .map((o) => o.trim())
                                  .filter(Boolean)
                                  .map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                              </select>
                            ) : (
                              <input
                                type={f.type}
                                value={fieldVal}
                                onChange={(e) => onFieldChange(e.target.value)}
                                placeholder={f.placeholder}
                                className={inputCls}
                              />
                            )}
                          </div>
                        );
                      })}
                      <button
                        type="submit"
                        disabled={isSending}
                        style={{ backgroundColor: primary }}
                        className={`mt-2 flex w-full items-center justify-center gap-2 py-3 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60 ${btnRadius}`}
                      >
                        {isSending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        {isSending ? "Mengirim..." : block.submitText || "Kirim Pesan"}
                      </button>
                    </form>
                  </div>
                </div>
              </section>
            );
          }

          /* 9. CTA BANNER */
          if (block.type === "cta") {
            return (
              <section
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <div
                  className="rounded-3xl p-8 text-center text-white shadow-md @sm:p-12"
                  style={{ backgroundColor: primary }}
                >
                  <h2 className="text-2xl font-extrabold @sm:text-3xl">{block.title}</h2>
                  {block.subtitle && (
                    <p className="mx-auto mt-2 max-w-xl text-sm opacity-90">{block.subtitle}</p>
                  )}
                  {block.buttonText && (
                    <a
                      href={block.buttonUrl || waUrl || "#contact"}
                      className={`mt-6 inline-block bg-white px-6 py-3 text-sm font-extrabold text-slate-900 shadow-sm hover:opacity-95 ${btnRadius}`}
                    >
                      {block.buttonText}
                    </a>
                  )}
                </div>
              </section>
            );
          }

          /* 10. CONTACT, WI-FI, PAYMENT & SOCIALS */
          if (block.type === "contact") {
            return (
              <section
                id="contact"
                key={block.id}
                {...selectProps}
                className={`mx-auto max-w-5xl px-4 py-10 @sm:px-6 ${previewRing}`}
              >
                <div className="mb-8 text-center">
                  <h2 className="text-2xl font-extrabold @sm:text-3xl">{block.title}</h2>
                  {block.subtitle && <p className={`mt-1.5 text-sm ${textMuted}`}>{block.subtitle}</p>}
                </div>

                {card.enableLoyalty && (
                  <div className="mb-4">
                    <LoyaltyCardWidget
                      slug={card.slug}
                      target={card.loyaltyTarget || 10}
                      reward={card.loyaltyReward || "Gratis 1 Menu Pilihan"}
                      minOrder={card.loyaltyMinOrder || 0}
                      cardSurface={cardBg}
                      subSurface={subtleBg}
                      mutedText={textMuted}
                    />
                  </div>
                )}

                <div className="grid gap-4 @md:grid-cols-2">
                  {/* Left: WA, Maps, Address, Hours */}
                  <div className={`space-y-4 rounded-2xl border p-5 shadow-xs ${cardBg}`}>
                    <h3 className="text-sm font-extrabold">Kontak & Lokasi</h3>
                    <div className="flex flex-wrap gap-2">
                      {normalizedWa && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackClick("whatsapp")}
                          className={`inline-flex items-center gap-2 bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 ${btnRadius}`}
                        >
                          <MessageCircle className="h-4 w-4" /> Chat WhatsApp
                        </a>
                      )}
                      {card.mapsUrl && (
                        <a
                          href={card.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackClick("maps")}
                          className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-bold ${subtleBg} ${btnRadius}`}
                        >
                          <MapPin className="h-4 w-4 text-red-500" /> Buka Google Maps
                        </a>
                      )}
                    </div>
                    {card.address && (
                      <p className={`flex items-start gap-2 text-xs ${textMuted}`}>
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{card.address}</span>
                      </p>
                    )}
                    {card.showHours && (
                      <p className={`flex items-center gap-2 text-xs ${textMuted}`}>
                        <Clock className="h-4 w-4 shrink-0" />
                        Jam Operasional: {card.openTime} – {card.closeTime}
                      </p>
                    )}

                    {/* Interactive Google Maps Embed */}
                    {block.showMapEmbed !== false && (card.address || card.businessName) && (
                      <div className="overflow-hidden rounded-xl border border-slate-200/50">
                        <iframe
                          title={`Peta Lokasi ${card.businessName || "Usaha"}`}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          src={`https://maps.google.com/maps?q=${encodeURIComponent(
                            card.address || card.businessName
                          )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                          className="h-48 w-full border-0"
                        />
                      </div>
                    )}

                    {/* Wi-Fi (Single or Multi) */}
                    {block.showWifi && card.showWifi && wifiList.length > 0 && (
                      <div className="space-y-2">
                        {wifiList.map((wifi) => (
                          <div key={wifi.id} className={`rounded-xl border p-3.5 ${subtleBg}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-xs font-bold">
                                <Wifi className="h-4 w-4 shrink-0 text-emerald-600" />
                                <span>
                                  {wifi.label ? `${wifi.label}: ` : "Wi-Fi: "}
                                  {wifi.ssid}
                                </span>
                              </div>
                              <div className="flex gap-1.5">
                                {wifi.security !== "nopass" && wifi.password && (
                                  <button
                                    type="button"
                                    onClick={() => copyValue(wifi.password, `wifi-${wifi.id}`)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                                  >
                                    {copiedKey === `wifi-${wifi.id}` ? (
                                      <>
                                        <Check className="h-3 w-3" /> Disalin
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3" /> Salin Pass
                                      </>
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setActiveWifiQr(wifi)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700"
                                >
                                  <QrCode className="h-3 w-3" /> QR
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Payment */}
                    {block.showPayment &&
                      card.showPayment &&
                      (card.qrisImageUrl || card.bankAccountNumber) && (
                        <div className={`rounded-xl border p-3.5 ${subtleBg}`}>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-bold">
                              <Wallet className="h-4 w-4 text-blue-600" />
                              {card.bankName || "QRIS & Pembayaran"}
                            </div>
                            <div className="flex gap-1.5">
                              {card.bankAccountNumber && (
                                <button
                                  type="button"
                                  onClick={() => copyValue(card.bankAccountNumber, "bank")}
                                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white"
                                >
                                  {copiedKey === "bank" ? "Disalin ✓" : card.bankAccountNumber}
                                </button>
                              )}
                              {card.qrisImageUrl && (
                                <button
                                  type="button"
                                  onClick={() => setShowQrisModal(true)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white"
                                >
                                  <QrCode className="h-3 w-3" /> QRIS
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                  </div>

                  {/* Right: Delivery Apps & Socials */}
                  {block.showSocials && card.showSocials && (
                    <div className={`space-y-4 rounded-2xl border p-5 shadow-xs ${cardBg}`}>
                      {card.socials.some((s) => DELIVERY_PLATFORMS.has(s.platform)) && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-extrabold">Pesan Antar Online</h3>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {card.socials
                              .filter((s) => DELIVERY_PLATFORMS.has(s.platform))
                              .map((s) => (
                                <a
                                  key={s.id}
                                  href={s.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => trackClick("social")}
                                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition hover:opacity-90 ${subtleBg}`}
                                >
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    <SocialIcon platform={s.platform} size="sm" />
                                    <span className="truncate text-xs font-bold">
                                      {getPlatformConfig(s.platform).name}
                                    </span>
                                  </div>
                                  <ExternalLink className={`h-3.5 w-3.5 shrink-0 ${textMuted}`} />
                                </a>
                              ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        <h3 className="text-sm font-extrabold">Ikuti Kami di Sosial Media</h3>
                        {card.socials.filter((s) => !DELIVERY_PLATFORMS.has(s.platform)).length ===
                        0 ? (
                          <p className={`text-xs ${textMuted}`}>Belum ada akun sosial media.</p>
                        ) : (
                          <div className="space-y-2">
                            {card.socials
                              .filter((s) => !DELIVERY_PLATFORMS.has(s.platform))
                              .map((s) => (
                                <a
                                  key={s.id}
                                  href={s.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => trackClick("social")}
                                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition hover:opacity-90 ${subtleBg}`}
                                >
                                  <div className="flex items-center gap-3">
                                    <SocialIcon platform={s.platform} size="sm" />
                                    <span className="text-xs font-bold">{s.label}</span>
                                  </div>
                                  <ExternalLink className={`h-4 w-4 ${textMuted}`} />
                                </a>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          return null;
        })}
      </main>

      {/* Footer */}
      {footerCfg.visible && (
        <footer
          data-block-id="__footer__"
          onClick={
            previewMode && onSelectBlock
              ? (e) => {
                  e.preventDefault();
                  onSelectBlock("__footer__");
                }
              : undefined
          }
          className={`border-t px-4 py-8 text-center text-xs transition-shadow ${
            footerIsDark
              ? "border-slate-800 bg-slate-950 text-slate-400"
              : "border-slate-200/80 bg-white text-slate-500"
          } ${
            previewMode
              ? selectedBlockId === "__footer__"
                ? "cursor-pointer ring-2 ring-blue-500 ring-inset"
                : "cursor-pointer hover:ring-1 hover:ring-blue-400/60 hover:ring-inset"
              : ""
          }`}
        >
          <div className="mx-auto max-w-5xl space-y-3">
            {footerCfg.tagline.trim() && (
              <p className="mx-auto max-w-lg text-xs opacity-90">{footerCfg.tagline}</p>
            )}
            {footerCfg.links.filter((l) => l.label.trim()).length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold">
                {footerCfg.links
                  .filter((l) => l.label.trim())
                  .map((l, idx) => (
                    <a
                      key={`${l.url}-${idx}`}
                      href={l.url.trim() || "#"}
                      className="transition hover:underline"
                    >
                      {l.label}
                    </a>
                  ))}
              </div>
            )}
            <div>
              {footerCfg.copyrightText.trim() ||
                `© ${new Date().getFullYear()} ${card.businessName || "Website Resmi"}. All rights reserved.`}
            </div>
            {!card.hideBranding && (
              <div className="text-[11px] opacity-80">
                Built with{" "}
                <a
                  href={getAppBaseUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold hover:underline"
                >
                  TapTic
                </a>
              </div>
            )}
          </div>
        </footer>
      )}

      {/* Floating Cart Bar */}
      {card.enableOrdering && cartCount > 0 && !previewMode && (
        <div className="fixed inset-x-0 bottom-4 z-30 px-4">
          <button
            type="button"
            onClick={() => setShowCheckout(true)}
            style={{ backgroundColor: primary }}
            className={`mx-auto flex w-full max-w-md items-center justify-between px-4 py-3.5 text-white shadow-xl ${btnRadius}`}
          >
            <div className="flex items-center gap-2.5">
              <ShoppingCart className="h-5 w-5" />
              <div className="text-left">
                <div className="text-xs font-extrabold">{cartCount} Item di Keranjang</div>
                <div className="text-[11px] opacity-90">{formatRupiah(cartTotals.total)}</div>
              </div>
            </div>
            <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-slate-900">
              Pesan Sekarang
            </span>
          </button>
        </div>
      )}

      {/* Checkout Modal */}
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
            <div className="my-3 space-y-2 rounded-2xl bg-slate-50 p-3 text-xs">
              {cartEntries.map((e) => (
                <div key={e.key} className="flex justify-between gap-2">
                  <span>
                    <strong>{e.quantity}x</strong> {e.product.name}
                    {e.suffix && <span className="text-slate-500">{e.suffix}</span>}
                  </span>
                  <span className="font-semibold">{formatRupiah(e.subtotal)}</span>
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
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs uppercase outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyVoucher()}
                      className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white"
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

              {cartTotals.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Diskon Voucher ({appliedVoucher})</span>
                  <span>-{formatRupiah(cartTotals.discount)}</span>
                </div>
              )}
              {cartTotals.service > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Biaya Layanan ({card.serviceChargePercent}%)</span>
                  <span>{formatRupiah(cartTotals.service)}</span>
                </div>
              )}
              {cartTotals.tax > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Pajak / PPN ({card.taxPercent}%)</span>
                  <span>{formatRupiah(cartTotals.tax)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold">
                <span>Total Bayar</span>
                <span style={{ color: primary }}>{formatRupiah(cartTotals.total)}</span>
              </div>
            </div>
            {orderError && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {orderError}
              </div>
            )}
            <form onSubmit={handleSubmitOrder} className="space-y-3">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama Pemesan *"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOrderType("DINE_IN")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold ${
                    orderType === "DINE_IN"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  <Utensils className="h-3.5 w-3.5" />
                  Makan di Tempat
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("TAKEAWAY")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold ${
                    orderType === "TAKEAWAY"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Bawa Pulang
                </button>
              </div>
              {card.enableTableNumber && orderType === "DINE_IN" && (
                <select
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Pilih Meja (Opsional)</option>
                  {Array.from({ length: Math.min(card.tableCount || 10, 100) }, (_, i) => i + 1).map(
                    (n) => (
                      <option key={n} value={String(n)}>
                        Meja {n}
                      </option>
                    )
                  )}
                </select>
              )}
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="No. WhatsApp (Opsional)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Email untuk Struk Digital (Opsional)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Catatan Pesanan (Opsional)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                {(card.hasDynamicQris || card.qrisImageUrl) && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("QRIS")}
                    className={`rounded-xl border-2 px-3 py-2 text-xs font-bold ${
                      paymentMethod === "QRIS"
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200"
                    }`}
                  >
                    {card.hasDynamicQris ? "QRIS Dinamis" : "QRIS Toko"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CASH")}
                  className={`rounded-xl border-2 px-3 py-2 text-xs font-bold ${
                    paymentMethod === "CASH"
                      ? "border-blue-600 bg-blue-50 text-blue-800"
                      : "border-slate-200"
                  }`}
                >
                  Bayar di Kasir
                </button>
              </div>
              {paymentMethod === "QRIS" && card.enableUniqueCode && (
                <p className="flex items-start gap-2 rounded-xl bg-blue-50 px-3 py-2 text-[11px] text-blue-800">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                  <span>
                    Pembayaran QRIS ditambah kode unik acak Rp 1–99 untuk verifikasi otomatis kasir.
                  </span>
                </p>
              )}
              <button
                type="submit"
                disabled={submittingOrder}
                style={{ backgroundColor: primary }}
                className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white disabled:opacity-60"
              >
                {submittingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
                Buat Pesanan & Bayar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Blog Reader Modal */}
      {activePost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                {activePost.date && <p className="text-xs text-slate-400">{activePost.date}</p>}
                <h3 className="mt-1 text-xl font-extrabold">{activePost.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {activePost.imageUrl && (
              <img
                src={activePost.imageUrl}
                alt={activePost.title}
                className="mt-4 max-h-64 w-full rounded-2xl object-cover"
              />
            )}
            <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {activePost.content}
            </div>
          </div>
        </div>
      )}

      {/* Gallery Lightbox */}
      {zoomImage && (
        <div
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Escape") setZoomImage(null);
          }}
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
        >
          <button
            type="button"
            aria-label="Tutup pratinjau gambar"
            onClick={() => setZoomImage(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={zoomImage}
            alt="Preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}

      {/* Wi-Fi QR Modal */}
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

      {/* QRIS Image Modal */}
      {showQrisModal && card.qrisImageUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">QRIS {card.businessName}</h3>
              <button
                type="button"
                aria-label="Tutup modal QRIS"
                onClick={() => setShowQrisModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={card.qrisImageUrl}
              alt="QRIS"
              className="mt-4 max-h-96 w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Floating WhatsApp Quick Chat Button */}
      {!previewMode && config.showFloatingWa !== false && waUrl && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackClick("whatsapp")}
          aria-label="Chat via WhatsApp"
          title="Chat WhatsApp"
          className={`fixed right-4 z-30 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg transition hover:bg-emerald-700 ${
            cartCount > 0 ? "bottom-20" : "bottom-5"
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">Chat WhatsApp</span>
        </a>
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
