"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Store,
  Star,
  Wifi,
  Share2,
  ShoppingBag,
  Save,
  ExternalLink,
  QrCode,
  LogOut,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  Loader2,
  Eye,
  KeyRound,
  Shield,
  User,
  Crown,
  Lock,
  Tag,
  Clock,
  Wallet,
  Link2,
  Globe,
  ClipboardList,
  Utensils,
  ShoppingCart,
  Search,
  MapPin,
  Award,
  Mail,
} from "lucide-react";
import jsQR from "jsqr";
import QrModal from "./QrModal";
import { useConfirmDialog } from "./ConfirmModal";
import SocialIcon from "./SocialIcon";
import OwnerOrdersTab from "./OwnerOrdersTab";
import OwnerInboxTab from "./OwnerInboxTab";
import PosLoyaltyTab from "./pos/PosLoyaltyTab";
import UpgradePlanModal from "./UpgradePlanModal";
import { isValidQrisPayload } from "@/lib/qris";
import {
  buildUpgradeWhatsAppUrl,
  getEffectivePlan,
  getPlanRemainingDays,
  isCardBusiness,
  isCardPro,
  PLAN_LIMITS,
} from "@/lib/plans";
import {
  SOCIAL_PLATFORMS,
  getPlatformConfig,
  extractSocialHandle,
  buildSocialUrl,
  buildDefaultSocialLabel,
} from "@/lib/socials";
import { parseVariants, type VariantGroup } from "@/lib/variants";
import { parseWifiNetworks, type WifiNetworkItem } from "@/lib/wifi";
import { buildWifiQrPayload } from "@/lib/utils";

export interface SocialItem {
  platform: string;
  label: string;
  url: string;
}

export interface ProductItemData {
  name: string;
  category: string;
  price: number;
  costPrice?: number;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  stock: number | null;
  variants: VariantGroup[];
}

export interface OwnerCardData {
  id: string;
  slug: string;
  customSlug: string;
  subdomain: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  status: string;
  plan: string;
  planExpiresAt: string | null;
  hideBranding: boolean;
  businessName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  accentColor: string;
  theme: "clean" | "dark" | "warm";
  showGoogleReview: boolean;
  directReviewMode: boolean;
  googleReviewUrl: string;
  googleReviewText: string;
  showPromo: boolean;
  promoTitle: string;
  promoText: string;
  promoCode: string;
  promoDiscountType: "NONE" | "PERCENT" | "NOMINAL";
  promoDiscountValue: number;
  promoMinOrder: number;
  enableLoyalty: boolean;
  loyaltyTarget: number;
  loyaltyReward: string;
  loyaltyMinOrder: number;
  showHours: boolean;
  openTime: string;
  closeTime: string;
  openDays: string;
  showPayment: boolean;
  qrisImageUrl: string;
  qrisPayload: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  enableOrdering: boolean;
  enableTableNumber: boolean;
  enableUniqueCode: boolean;
  tableCount: number;
  showWifi: boolean;
  wifiSsid: string;
  wifiPassword: string;
  wifiSecurity: "WPA" | "WEP" | "nopass";
  wifiNetworks: WifiNetworkItem[];
  showContact: boolean;
  whatsappNumber: string;
  whatsappMessage: string;
  address: string;
  mapsUrl: string;
  showSocials: boolean;
  showCatalog: boolean;
  catalogTitle: string;
  viewsCount: number;
  reviewClicks: number;
  whatsappClicks: number;
  socialClicks: number;
  mapsClicks: number;
  socials: SocialItem[];
  products: ProductItemData[];
}

const ACCENT_PRESETS = [
  "#2563eb",
  "#0f172a",
  "#b45309",
  "#059669",
  "#dc2626",
  "#7c3aed",
  "#db2777",
];

const DAY_OPTIONS = [
  { key: "1", label: "Sen" },
  { key: "2", label: "Sel" },
  { key: "3", label: "Rab" },
  { key: "4", label: "Kam" },
  { key: "5", label: "Jum" },
  { key: "6", label: "Sab" },
  { key: "0", label: "Min" },
];

type TabKey = "profile" | "review" | "promo" | "wifi" | "socials" | "catalog" | "member" | "inbox" | "orders";

export default function OwnerDashboard({
  initialCards,
  userName,
  userRole,
  justActivatedSlug,
  initialSubOrderId,
}: {
  initialCards: OwnerCardData[];
  userName: string;
  userRole: string;
  justActivatedSlug?: string;
  initialSubOrderId?: string;
}) {
  const router = useRouter();
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [cards, setCards] = useState<OwnerCardData[]>(initialCards);
  const defaultIdx = justActivatedSlug
    ? Math.max(0, initialCards.findIndex((c) => c.slug === justActivatedSlug))
    : 0;
  const [selectedIdx, setSelectedIdx] = useState(defaultIdx);
  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<string>(
    justActivatedSlug ? "Kartu berhasil diaktifkan! Silakan lengkapi data usaha Anda." : ""
  );
  const [error, setError] = useState("");
  const [showQr, setShowQr] = useState(false);
  const [tableQrNumber, setTableQrNumber] = useState<number | null>(null);
  const [wifiQrItem, setWifiQrItem] = useState<WifiNetworkItem | null>(null);
  const [upgradeModalTarget, setUpgradeModalTarget] = useState<"PRO" | "BUSINESS" | null>(null);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [unreadInboxCount, setUnreadInboxCount] = useState(0);

  // Load unread form submissions count for active card
  useEffect(() => {
    const activeCardId = cards[selectedIdx]?.id;
    if (!activeCardId) return;
    let alive = true;
    fetch(`/api/owner/cards/${activeCardId}/forms`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d && typeof d.unreadCount === "number") {
          setUnreadInboxCount(d.unreadCount);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [cards, selectedIdx]);

  // Auto-sync Midtrans payment if redirected back with ?sub_order=...
  useEffect(() => {
    if (!initialSubOrderId || initialCards.length === 0) return;
    let active = true;
    const cardId = initialCards[defaultIdx]?.id || initialCards[0]?.id;
    if (!cardId) return;
    fetch(`/api/owner/cards/${cardId}/subscription?syncOrderId=${encodeURIComponent(initialSubOrderId)}`, {
      cache: "no-store",
    })
      .then((res) => res.json().catch(() => ({})))
      .then((data) => {
        if (!active) return;
        if (data?.card?.plan) {
          setCards((prev) =>
            prev.map((c) =>
              c.id === cardId
                ? {
                    ...c,
                    plan: data.card.plan,
                    planExpiresAt: data.card.planExpiresAt ?? null,
                  }
                : c
            )
          );
          if (data.syncedStatus === "PAID") {
            setToast(`Pembayaran berhasil! Paket TapTic ${data.card.plan} Anda sudah aktif otomatis.`);
            setTimeout(() => setToast(""), 5000);
          } else {
            setUpgradeModalTarget(data.card.plan === "PRO" ? "BUSINESS" : "PRO");
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSubOrderId]);
  const [qrisDecodeMsg, setQrisDecodeMsg] = useState("");
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeSearching, setPlaceSearching] = useState(false);
  const [placeResults, setPlaceResults] = useState<
    {
      placeId: string;
      name: string;
      address: string;
      mapsUrl: string;
      reviewUrl: string;
      rating: number | null;
      reviewCount: number;
    }[]
  >([]);
  const [placeError, setPlaceError] = useState("");
  const [placeConfigured, setPlaceConfigured] = useState(true);

  async function handleSearchPlaces(overrideQuery?: string) {
    const q = (overrideQuery ?? placeQuery).trim();
    if (q.length < 2) {
      setPlaceError("Ketik minimal 2 huruf nama usaha atau kota Anda.");
      return;
    }
    setPlaceSearching(true);
    setPlaceError("");
    setPlaceResults([]);
    try {
      const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (data.configured === false) {
        setPlaceConfigured(false);
        setPlaceError(
          "Pencarian otomatis Google Maps membutuhkan SERPER_API_KEY (gratis tanpa kartu) atau GOOGLE_PLACES_API_KEY di .env server."
        );
        return;
      }
      if (!res.ok) {
        setPlaceError(data.error || "Gagal mencari lokasi usaha di Google Maps");
        return;
      }
      const list = Array.isArray(data.places) ? data.places : [];
      setPlaceResults(list);
      if (list.length === 0) {
        setPlaceError("Usaha tidak ditemukan. Coba tambahkan nama kota (misal: Kopi Senja Surabaya).");
      }
    } catch {
      setPlaceError("Gagal terhubung ke server");
    } finally {
      setPlaceSearching(false);
    }
  }

  const current = cards[selectedIdx];
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const rootDomain =
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    (typeof window !== "undefined" ? window.location.hostname.replace(/^www\./, "") : "taptic.my.id");

  async function decodeQrisFromFile(file: File): Promise<string | null> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxDim = 1200;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code?.data && isValidQrisPayload(code.data)) {
            resolve(code.data.trim());
          } else {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = String(reader.result);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  function updateCurrent(patch: Partial<OwnerCardData>) {
    setCards((prev) =>
      prev.map((card, idx) => (idx === selectedIdx ? { ...card, ...patch } : card))
    );
    setIsDirty(true);
  }

  async function uploadImage(file: File): Promise<string | null> {
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal unggah gambar");
        return null;
      }
      return data.url;
    } catch {
      setError("Gagal mengunggah gambar");
      return null;
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    if (!current) return;
    setSaving(true);
    setError("");
    setToast("");

    try {
      const res = await fetch(`/api/owner/cards/${current.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: current.businessName,
          tagline: current.tagline,
          description: current.description,
          logoUrl: current.logoUrl,
          accentColor: current.accentColor,
          theme: current.theme,
          hideBranding: current.hideBranding,
          customSlug: current.customSlug,
          subdomain: current.subdomain,
          seoTitle: current.seoTitle,
          seoDescription: current.seoDescription,
          seoKeywords: current.seoKeywords,
          showGoogleReview: current.showGoogleReview,
          directReviewMode: current.directReviewMode,
          googleReviewUrl: current.googleReviewUrl,
          googleReviewText: current.googleReviewText,
          showPromo: current.showPromo,
          promoTitle: current.promoTitle,
          promoText: current.promoText,
          promoCode: current.promoCode,
          promoDiscountType: current.promoDiscountType,
          promoDiscountValue: current.promoDiscountValue,
          promoMinOrder: current.promoMinOrder,
          enableLoyalty: current.enableLoyalty,
          loyaltyTarget: current.loyaltyTarget,
          loyaltyReward: current.loyaltyReward,
          loyaltyMinOrder: current.loyaltyMinOrder,
          showHours: current.showHours,
          openTime: current.openTime,
          closeTime: current.closeTime,
          openDays: current.openDays,
          showPayment: current.showPayment,
          qrisImageUrl: current.qrisImageUrl,
          qrisPayload: current.qrisPayload,
          bankName: current.bankName,
          bankAccountNumber: current.bankAccountNumber,
          bankAccountHolder: current.bankAccountHolder,
          enableOrdering: current.enableOrdering,
          enableTableNumber: current.enableTableNumber,
          enableUniqueCode: current.enableUniqueCode,
          tableCount: current.tableCount,
          showWifi: current.showWifi,
          wifiSsid: current.wifiSsid,
          wifiPassword: current.wifiPassword,
          wifiSecurity: current.wifiSecurity,
          wifiNetworks: current.wifiNetworks,
          showContact: current.showContact,
          whatsappNumber: current.whatsappNumber,
          whatsappMessage: current.whatsappMessage,
          address: current.address,
          mapsUrl: current.mapsUrl,
          showSocials: current.showSocials,
          showCatalog: current.showCatalog,
          catalogTitle: current.catalogTitle,
          socials: current.socials
            .map((s) => {
              const url = buildSocialUrl(s.platform, s.url);
              const label = s.label.trim() || buildDefaultSocialLabel(s.platform, s.url);
              return { platform: s.platform, label, url };
            })
            .filter((s) => s.url.trim()),
          products: current.products.filter((p) => p.name.trim()),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan");
        setSaving(false);
        return;
      }

      setCards((prev) =>
        prev.map((c, idx) =>
          idx === selectedIdx
            ? {
                ...c,
                ...data.card,
                customSlug: data.card.customSlug || "",
                subdomain: data.card.subdomain || "",
                wifiNetworks: parseWifiNetworks(
                  data.card.wifiList,
                  data.card.wifiSsid,
                  data.card.wifiPassword,
                  data.card.wifiSecurity
                ),
                products: Array.isArray(data.card.products)
                  ? data.card.products.map(
                      (p: ProductItemData & { variants?: string | VariantGroup[] | null }) => ({
                        ...p,
                        stock: p.stock ?? null,
                        variants: Array.isArray(p.variants)
                          ? p.variants
                          : parseVariants(p.variants),
                      })
                    )
                  : c.products,
              }
            : c
        )
      );
      setToast("Perubahan berhasil disimpan! Kartu publik langsung terupdate.");
      setIsDirty(false);
      setTimeout(() => setToast(""), 4000);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    askConfirm({
      title: "Keluar dari Akun?",
      description:
        "Anda akan keluar dari Dashboard Owner. Pastikan semua perubahan data usaha sudah disimpan sebelum keluar.",
      confirmLabel: "Ya, Keluar",
      variant: "warning",
      icon: "logout",
      onConfirm: async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
      },
    });
  }

  if (!current) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <KeyRound className="mx-auto h-12 w-12 text-blue-600" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Belum Ada Kartu Aktif</h1>
          <p className="mt-2 text-sm text-slate-600">
            Halo {userName}, akun Anda belum terhubung dengan kartu pintar mana pun. Aktivasi kartu
            pertama Anda sekarang!
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href="/activate"
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Aktivasi Kartu Baru
            </Link>
            <Link
              href="/profile"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <User className="h-4 w-4" /> Pengaturan Profil
            </Link>
            {userRole === "ADMIN" && (
              <Link
                href="/admin"
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Kembali ke Panel Super Admin
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="rounded-xl px-4 py-2 text-sm text-slate-500 hover:bg-slate-100"
            >
              Keluar
            </button>
          </div>
        </div>
        {confirmModalElement}
      </div>
    );
  }

  const effectivePlan = getEffectivePlan(current);
  const isPro = isCardPro(current);
  const isBiz = isCardBusiness(current);
  const remainingDays = getPlanRemainingDays(current.planExpiresAt);
  const maxSocials = isPro ? PLAN_LIMITS.PRO.maxSocials : PLAN_LIMITS.BASIC.maxSocials;
  const maxProducts = isPro ? PLAN_LIMITS.PRO.maxProducts : PLAN_LIMITS.BASIC.maxProducts;
  const maxWifi = isPro ? PLAN_LIMITS.PRO.maxWifi : PLAN_LIMITS.BASIC.maxWifi;

  const tabs: {
    key: TabKey;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    proOnly?: boolean;
    bizOnly?: boolean;
    badge?: number;
  }[] = [
    { key: "profile", label: "Profil & SEO", shortLabel: "Profil", icon: <Store className="h-4 w-4" /> },
    { key: "review", label: "Review", shortLabel: "Review", icon: <Star className="h-4 w-4" /> },
    { key: "promo", label: "Promo & QRIS", shortLabel: "Promo", icon: <Tag className="h-4 w-4" /> },
    { key: "wifi", label: "Wi-Fi", shortLabel: "Wi-Fi", icon: <Wifi className="h-4 w-4" /> },
    { key: "socials", label: "Sosmed & Kontak", shortLabel: "Sosmed", icon: <Share2 className="h-4 w-4" /> },
    { key: "catalog", label: "Katalog", shortLabel: "Katalog", icon: <ShoppingBag className="h-4 w-4" /> },
    {
      key: "member",
      label: "Member",
      shortLabel: "Member",
      icon: <Award className="h-4 w-4" />,
      proOnly: true,
    },
    {
      key: "inbox",
      label: "Pesan",
      shortLabel: "Pesan",
      icon: <Mail className="h-4 w-4" />,
      proOnly: true,
      badge: unreadInboxCount,
    },
    {
      key: "orders",
      label: "Pesanan",
      shortLabel: "Pesanan",
      icon: <ClipboardList className="h-4 w-4" />,
      bizOnly: true,
      badge: pendingOrdersCount,
    },
  ];

  const publicSlug = isPro && current.customSlug ? current.customSlug : current.slug;
  const activeDaysSet = new Set(
    (current.openDays || "")
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean)
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-[calc(6rem+env(safe-area-inset-bottom))]">
      {/* Header — 1-Row Sleek Mobile App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link href="/" className="shrink-0">
              <img
                src="/logo-taptic.png"
                alt="TapTic Card"
                className="h-7 w-auto object-contain sm:h-10"
              />
            </Link>
            <div className="min-w-0 border-l border-slate-200 pl-2 sm:pl-3">
              <h1 className="truncate text-xs font-extrabold text-slate-900 sm:text-base">
                Dashboard Owner
              </h1>
              <p className="truncate text-[11px] text-slate-500 sm:text-xs">Halo, {userName}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {userRole === "ADMIN" && (
              <Link
                href="/admin"
                title="Panel Super Admin"
                aria-label="Panel Super Admin"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:h-auto sm:py-1.5"
              >
                <Shield className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <Link
              href="/profile"
              title="Profil Akun"
              aria-label="Profil Akun"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:h-auto sm:py-1.5"
            >
              <User className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Profil</span>
            </Link>
            <Link
              href="/activate"
              title="Aktivasi Kartu Baru"
              aria-label="Aktivasi Kartu Baru"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 sm:h-auto sm:py-1.5"
            >
              <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Aktivasi Kartu</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              aria-label="Keluar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600 sm:h-auto sm:w-auto sm:p-2"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-3.5 px-3 pt-3.5 sm:space-y-5 sm:px-6 sm:pt-5">
        {/* Mobile-First Business Hero Card & Symmetrical Quick Actions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5">
          {/* Store Identity Row */}
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 sm:h-14 sm:w-14">
              {current.logoUrl ? (
                <img
                  src={current.logoUrl}
                  alt={current.businessName || "Logo Usaha"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-6 w-6 text-slate-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              {cards.length > 1 ? (
                <div>
                  <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Pilih Usaha / Kartu ({cards.length})
                  </label>
                  <select
                    value={selectedIdx}
                    onChange={(e) => {
                      setSelectedIdx(Number(e.target.value));
                      setIsDirty(false);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm font-bold text-slate-900 outline-none focus:border-blue-500"
                  >
                    {cards.map((c, idx) => (
                      <option key={c.id} value={idx}>
                        {c.businessName || c.slug} (/c/{c.slug})
                      </option>
                    ))}
                  </select>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500">
                    <span
                      className={`rounded-full px-2 py-0.5 font-sans text-[10px] font-extrabold ${
                        effectivePlan === "BUSINESS"
                          ? "bg-indigo-100 text-indigo-800"
                          : effectivePlan === "PRO"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {effectivePlan}
                    </span>
                    <span>/c/{publicSlug}</span>
                    {isPro && current.subdomain && (
                      <span className="truncate text-indigo-600">
                        • {current.subdomain}.taptic.my.id
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-base font-extrabold text-slate-900 sm:text-lg">
                      {current.businessName || "Kartu Bisnis Anda"}
                    </h2>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        effectivePlan === "BUSINESS"
                          ? "bg-indigo-100 text-indigo-800"
                          : effectivePlan === "PRO"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {effectivePlan}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-slate-500">
                    <span>/c/{publicSlug}</span>
                    {isPro && current.subdomain && (
                      <span className="truncate text-indigo-600">
                        • {current.subdomain}.taptic.my.id
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Symmetrical 2x2 Action Grid on Mobile, 4-Column Row on Desktop */}
          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Link
              href={`/pos/${current.id}`}
              target="_blank"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white shadow-2xs transition active:scale-[0.98] hover:bg-emerald-700"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span>Kasir POS</span>
              {!isBiz && <Lock className="h-3 w-3 opacity-80" />}
            </Link>

            <Link
              href={`/builder/${current.id}`}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-2xs transition active:scale-[0.98] hover:bg-indigo-700"
            >
              <Globe className="h-4 w-4 shrink-0" />
              <span className="truncate">Website</span>
              {!isPro && <Lock className="h-3 w-3 opacity-80" />}
            </Link>

            <Link
              href={`/c/${publicSlug}`}
              target="_blank"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white shadow-2xs transition active:scale-[0.98] hover:bg-slate-800"
            >
              <Eye className="h-4 w-4 shrink-0" />
              <span>Lihat Kartu</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </Link>

            <button
              type="button"
              onClick={() => setShowQr(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800 transition active:scale-[0.98] hover:bg-slate-100"
            >
              <QrCode className="h-4 w-4 shrink-0 text-blue-600" />
              <span>QR Kartu</span>
            </button>
          </div>

          {/* Detailed Analytics Strip — Clean 1-Row 5-Tile Grid on All Devices */}
          {isPro ? (
            <div className="mt-3.5 grid grid-cols-5 gap-1.5 border-t border-slate-100 pt-3 text-center sm:gap-2">
              <div className="rounded-xl bg-slate-50 px-1 py-2 sm:px-2">
                <div className="text-[10px] font-semibold text-slate-500">Tap</div>
                <div className="mt-0.5 text-sm font-extrabold text-slate-900 sm:text-base">
                  {current.viewsCount}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50/80 px-1 py-2 sm:px-2">
                <div className="text-[10px] font-semibold text-amber-700">Review</div>
                <div className="mt-0.5 text-sm font-extrabold text-amber-700 sm:text-base">
                  {current.reviewClicks}
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50/80 px-1 py-2 sm:px-2">
                <div className="text-[10px] font-semibold text-emerald-700">WA</div>
                <div className="mt-0.5 text-sm font-extrabold text-emerald-700 sm:text-base">
                  {current.whatsappClicks}
                </div>
              </div>
              <div className="rounded-xl bg-blue-50/80 px-1 py-2 sm:px-2">
                <div className="text-[10px] font-semibold text-blue-700">Sosmed</div>
                <div className="mt-0.5 text-sm font-extrabold text-blue-700 sm:text-base">
                  {current.socialClicks}
                </div>
              </div>
              <div className="rounded-xl bg-rose-50/80 px-1 py-2 sm:px-2">
                <div className="text-[10px] font-semibold text-rose-700">Maps</div>
                <div className="mt-0.5 text-sm font-extrabold text-rose-700 sm:text-base">
                  {current.mapsClicks}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-500">
                Total Tap: <strong className="text-slate-900">{current.viewsCount}</strong>
              </span>
              <button
                type="button"
                onClick={() => setUpgradeModalTarget("PRO")}
                className="inline-flex items-center gap-1 font-bold text-amber-700 hover:underline"
              >
                <Lock className="h-3 w-3" /> Buka Statistik Lengkap (PRO)
              </button>
            </div>
          )}
        </div>

        {/* Plan Status Banner — 3-Tier (BUSINESS / PRO / BASIC) */}
        <div
          className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:p-4 ${
            isPro && remainingDays !== null && remainingDays <= 3
              ? "border-red-300 bg-gradient-to-r from-red-50 to-orange-50"
              : isPro && remainingDays !== null && remainingDays <= 7
              ? "border-orange-300 bg-gradient-to-r from-orange-50 to-amber-50"
              : isBiz
              ? "border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 to-purple-50/50"
              : isPro
              ? "border-amber-200/80 bg-gradient-to-r from-amber-50/80 to-orange-50/40"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${
                isPro && remainingDays !== null && remainingDays <= 3
                  ? "bg-red-600 text-white"
                  : isBiz
                  ? "bg-indigo-600 text-white"
                  : isPro
                  ? "bg-amber-500 text-white"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              <Crown className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0 flex-1">
              {isBiz ? (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-xs font-extrabold sm:text-sm ${
                        remainingDays !== null && remainingDays <= 3
                          ? "text-red-900"
                          : "text-indigo-950"
                      }`}
                    >
                      {remainingDays !== null && remainingDays <= 7
                        ? "Segera Perpanjang BUSINESS!"
                        : "TapTic BUSINESS Aktif"}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        remainingDays !== null && remainingDays <= 3
                          ? "bg-red-600 text-white"
                          : remainingDays !== null && remainingDays <= 7
                          ? "bg-orange-500 text-white"
                          : "bg-indigo-200/80 text-indigo-900"
                      }`}
                    >
                      {remainingDays !== null ? `Sisa ${remainingDays} hari` : "Lifetime"}
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 text-[11px] leading-snug sm:text-xs ${
                      remainingDays !== null && remainingDays <= 3
                        ? "text-red-700"
                        : "text-indigo-900/75"
                    }`}
                  >
                    {remainingDays !== null && remainingDays <= 7
                      ? `Berakhir ${remainingDays} hari lagi. Perpanjang agar POS, QRIS Dinamis, Tutup Shift & Website tetap aktif.`
                      : "Semua fitur lengkap aktif: Kasir POS, Self-Order QRIS Dinamis, Tutup Shift, Laba Bersih HPP & Website SEO."}
                  </p>
                </>
              ) : isPro ? (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-xs font-extrabold sm:text-sm ${
                        remainingDays !== null && remainingDays <= 3
                          ? "text-red-900"
                          : "text-amber-950"
                      }`}
                    >
                      {remainingDays !== null && remainingDays <= 7
                        ? "Segera Perpanjang PRO!"
                        : "TapTic PRO Aktif"}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        remainingDays !== null && remainingDays <= 3
                          ? "bg-red-600 text-white"
                          : remainingDays !== null && remainingDays <= 7
                          ? "bg-orange-500 text-white"
                          : "bg-amber-200/80 text-amber-900"
                      }`}
                    >
                      {remainingDays !== null ? `Sisa ${remainingDays} hari` : "Lifetime"}
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 text-[11px] leading-snug sm:text-xs ${
                      remainingDays !== null && remainingDays <= 3
                        ? "text-red-700"
                        : "text-amber-800/80"
                    }`}
                  >
                    {remainingDays !== null && remainingDays <= 7
                      ? `Berakhir ${remainingDays} hari lagi. Perpanjang PRO atau naik ke BUSINESS untuk buka Kasir POS & QRIS Dinamis.`
                      : "Website Builder, Subdomain SEO, Wi-Fi & Unlimited Katalog aktif. Upgrade ke BUSINESS untuk Kasir POS & Self-Order!"}
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      Paket BASIC
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      Gratis Selamanya
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500 sm:text-xs">
                    Maks. 2 Sosmed &amp; 5 Katalog. Upgrade ke PRO (Website) atau BUSINESS (POS &amp; QRIS Dinamis)!
                  </p>
                </>
              )}
            </div>
          </div>

          {(!isBiz || remainingDays !== null) && (
            <button
              type="button"
              onClick={() => setUpgradeModalTarget(isPro ? "BUSINESS" : "PRO")}
              className={`inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-2xs transition sm:w-auto sm:py-2.5 ${
                isBiz
                  ? "border border-indigo-300 bg-white text-indigo-900 hover:bg-indigo-50"
                  : isPro
                  ? "bg-indigo-600 text-white hover:bg-indigo-700"
                  : "bg-amber-500 text-white hover:bg-amber-600"
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              {isBiz ? "Perpanjang BUSINESS" : isPro ? "Upgrade ke BUSINESS" : "Upgrade ke PRO"}
            </button>
          )}
        </div>

        {/* Navigation Menu — Zero-Scroll 4-Col App Grid on Mobile, Sleek Horizontal Bar on Desktop */}
        <div>
          {/* Mobile Grid Navigation */}
          <div className="grid grid-cols-4 gap-1.5 sm:hidden">
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2.5 text-center transition active:scale-[0.97] ${
                    active
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span className={active ? "text-white" : "text-slate-500"}>{tab.icon}</span>
                  <span className="w-full truncate text-[11px] font-bold leading-tight">
                    {tab.shortLabel}
                  </span>
                  {tab.badge && tab.badge > 0 ? (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold leading-none text-white">
                      {tab.badge}
                    </span>
                  ) : null}
                  {((tab.proOnly && !isPro) || (tab.bizOnly && !isBiz)) && (
                    <Lock
                      className={`absolute right-1.5 top-1.5 h-2.5 w-2.5 ${
                        active ? "text-white/80" : tab.bizOnly ? "text-indigo-500" : "text-amber-500"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Desktop Horizontal Tabs */}
          <div className="no-scrollbar hidden gap-1.5 overflow-x-auto pb-1 sm:flex">
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                  {tab.badge && tab.badge > 0 ? (
                    <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {tab.badge}
                    </span>
                  ) : null}
                  {((tab.proOnly && !isPro) || (tab.bizOnly && !isBiz)) && (
                    <Lock className="h-3 w-3 opacity-70" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
          {/* TAB 1: PROFIL & TAMPILAN */}
          {activeTab === "profile" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">Profil & Tampilan Kartu</h2>
                <p className="text-xs text-slate-500">
                  Informasi utama yang pertama kali dilihat pelanggan saat tap kartu Anda.
                </p>
              </div>

              {/* Logo Upload */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  {current.logoUrl ? (
                    <img
                      src={current.logoUrl}
                      alt="Logo"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Store className="h-8 w-8 text-slate-300" />
                  )}
                </div>
                <div className="space-y-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Unggah Logo Usaha (Maks. 3MB)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await uploadImage(file);
                        if (url) updateCurrent({ logoUrl: url });
                      }}
                    />
                  </label>
                  {current.logoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        askConfirm({
                          title: "Hapus Logo Usaha?",
                          description:
                            "Logo usaha akan dihapus dari halaman kartu dan website Anda setelah Anda menekan Simpan Perubahan.",
                          confirmLabel: "Ya, Hapus Logo",
                          variant: "danger",
                          icon: "trash",
                          onConfirm: () => updateCurrent({ logoUrl: "" }),
                        })
                      }
                      className="ml-2 text-xs text-red-600 hover:underline"
                    >
                      Hapus Logo
                    </button>
                  )}
                  <p className="text-xs text-slate-400">Format JPG, PNG, atau WebP.</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nama Usaha / Toko / Kafe *
                  </label>
                  <input
                    type="text"
                    value={current.businessName}
                    onChange={(e) => updateCurrent({ businessName: e.target.value })}
                    placeholder="Contoh: Kopi Senja Nusantara"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tagline Singkat
                  </label>
                  <input
                    type="text"
                    value={current.tagline}
                    onChange={(e) => updateCurrent({ tagline: e.target.value })}
                    placeholder="Contoh: Specialty Coffee & Pastry"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={3}
                  value={current.description}
                  onChange={(e) => updateCurrent({ description: e.target.value })}
                  placeholder="Ceritakan singkat tentang usaha atau jam buka Anda..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Theme & Accent */}
              <div className="grid gap-5 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700">
                    Pilih Tema Latar
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "clean", name: "Clean", bg: "bg-white border-slate-300 text-slate-800", pro: false },
                      { id: "warm", name: "Warm", bg: "bg-amber-50 border-amber-300 text-amber-900", pro: true },
                      { id: "dark", name: "Dark", bg: "bg-slate-900 border-slate-700 text-white", pro: true },
                    ].map((t) => {
                      const locked = t.pro && !isPro;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={locked}
                          onClick={() => updateCurrent({ theme: t.id as "clean" | "dark" | "warm" })}
                          className={`inline-flex items-center justify-center gap-1 rounded-xl border-2 px-3 py-2.5 text-xs font-bold transition ${
                            t.bg
                          } ${current.theme === t.id ? "ring-2 ring-blue-500 ring-offset-1" : "opacity-75"} ${
                            locked ? "cursor-not-allowed opacity-50" : ""
                          }`}
                        >
                          {t.name}
                          {locked && <Lock className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700">
                    Warna Tombol Utama
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {ACCENT_PRESETS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => updateCurrent({ accentColor: color })}
                        style={{ backgroundColor: color }}
                        className={`h-8 w-8 rounded-full border-2 transition ${
                          current.accentColor === color
                            ? "scale-110 border-slate-900"
                            : "border-white shadow-xs"
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={current.accentColor}
                      onChange={(e) => updateCurrent({ accentColor: e.target.value })}
                      className="h-8 w-10 cursor-pointer rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
              </div>

              {/* Custom Vanity URL (Pro Only) */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Link2 className="h-3.5 w-3.5 text-blue-600" />
                    Link Cantik (Custom URL untuk Bio Sosmed)
                    {!isPro && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <Crown className="h-2.5 w-2.5" /> PRO
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white">
                  <span className="shrink-0 border-r border-slate-200 bg-slate-100 px-3 py-2 text-xs font-mono text-slate-500">
                    /c/
                  </span>
                  <input
                    type="text"
                    disabled={!isPro}
                    value={current.customSlug}
                    onChange={(e) =>
                      updateCurrent({
                        customSlug: e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]/g, ""),
                      })
                    }
                    placeholder="misal: kopisenja"
                    className="w-full px-3 py-2 font-mono text-xs outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Link kartu fisik asli (<span className="font-mono">/c/{current.slug}</span>) tetap
                  berfungsi selamanya.
                </p>

                {/* Custom Subdomain (PRO) */}
                <div className="border-t border-slate-200/80 pt-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Globe className="h-3.5 w-3.5 text-indigo-600" />
                    Custom Subdomain Usaha
                    {!isPro && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <Crown className="h-2.5 w-2.5" /> PRO
                      </span>
                    )}
                  </div>
                  <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white">
                    <input
                      type="text"
                      disabled={!isPro}
                      value={current.subdomain}
                      onChange={(e) =>
                        updateCurrent({
                          subdomain: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, ""),
                        })
                      }
                      placeholder="namausaha"
                      className="w-full px-3 py-2 font-mono text-xs outline-none disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    <span className="shrink-0 border-l border-slate-200 bg-slate-100 px-3 py-2 font-mono text-xs text-slate-500">
                      .{rootDomain}
                    </span>
                  </div>
                  {isPro && current.subdomain && (
                    <p className="mt-1 text-[11px] text-indigo-700">
                      Alamat web Anda:{" "}
                      <a
                        href={`https://${current.subdomain}.${rootDomain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-bold underline"
                      >
                        https://{current.subdomain}.{rootDomain}
                      </a>
                    </p>
                  )}
                </div>
              </div>

              {/* SEO Web Settings (PRO) */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Globe className="h-3.5 w-3.5 text-emerald-600" />
                  SEO Web (Agar Mudah Ditemukan di Google)
                  {!isPro && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      <Crown className="h-2.5 w-2.5" /> PRO
                    </span>
                  )}
                </div>
                <div className="space-y-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Judul SEO (Tampil di Hasil Pencarian Google)
                    </label>
                    <input
                      type="text"
                      disabled={!isPro}
                      value={current.seoTitle}
                      onChange={(e) => updateCurrent({ seoTitle: e.target.value })}
                      placeholder={`${current.businessName || "Nama Usaha"} — ${
                        current.tagline || "Kafe & Menu Terbaik"
                      }`}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Deskripsi SEO (Meta Description)
                    </label>
                    <textarea
                      rows={2}
                      disabled={!isPro}
                      value={current.seoDescription}
                      onChange={(e) => updateCurrent({ seoDescription: e.target.value })}
                      placeholder="Contoh: Pesan kopi specialty & pastry segar di Kopi Senja Jakarta Selatan. Tersedia Wi-Fi cepat & pembayaran QRIS."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Kata Kunci Pencarian (pisahkan dengan koma)
                    </label>
                    <input
                      type="text"
                      disabled={!isPro}
                      value={current.seoKeywords}
                      onChange={(e) => updateCurrent({ seoKeywords: e.target.value })}
                      placeholder="kafe jakarta, kopi susu gula aren, menu kopi senja"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Operating Hours (Pro Only) */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Clock className="h-3.5 w-3.5 text-emerald-600" />
                      Jam Operasional & Status Buka/Tutup Otomatis
                      {!isPro && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Crown className="h-2.5 w-2.5" /> PRO
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Menampilkan badge hijau &quot;Sedang Buka&quot; atau merah &quot;Tutup&quot;
                      secara otomatis.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!isPro}
                    checked={isPro && current.showHours}
                    onChange={(e) => updateCurrent({ showHours: e.target.checked })}
                    className="h-5 w-5 rounded border-slate-300 text-blue-600 disabled:opacity-40"
                  />
                </div>

                {isPro && current.showHours && (
                  <div className="space-y-3 border-t border-slate-200/80 pt-3">
                    <div>
                      <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                        Hari Buka:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {DAY_OPTIONS.map((d) => {
                          const active = activeDaysSet.has(d.key);
                          return (
                            <button
                              key={d.key}
                              type="button"
                              onClick={() => {
                                const next = new Set(activeDaysSet);
                                if (active) next.delete(d.key);
                                else next.add(d.key);
                                updateCurrent({ openDays: Array.from(next).join(",") });
                              }}
                              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                active
                                  ? "bg-emerald-600 text-white"
                                  : "border border-slate-300 bg-white text-slate-600"
                              }`}
                            >
                              {d.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Jam Buka
                        </label>
                        <input
                          type="time"
                          value={current.openTime}
                          onChange={(e) => updateCurrent({ openTime: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Jam Tutup
                        </label>
                        <input
                          type="time"
                          value={current.closeTime}
                          onChange={(e) => updateCurrent({ closeTime: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Hide Branding (Pro Only) */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    Sembunyikan Watermark &quot;Powered by TapTic&quot;
                    {!isPro && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <Crown className="h-2.5 w-2.5" /> PRO
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Tampilkan halaman kartu 100% atas nama brand usaha Anda sendiri.
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={!isPro}
                  checked={isPro && current.hideBranding}
                  onChange={(e) => updateCurrent({ hideBranding: e.target.checked })}
                  className="h-5 w-5 rounded border-slate-300 text-blue-600 disabled:opacity-40"
                />
              </div>
            </div>
          )}

          {/* TAB 2: GOOGLE REVIEW */}
          {activeTab === "review" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Tombol Google Review</h2>
                  <p className="text-xs text-slate-500">
                    Arahkan pelanggan langsung ke halaman ulasan Google Maps bisnis Anda.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={current.showGoogleReview}
                    onChange={(e) => updateCurrent({ showGoogleReview: e.target.checked })}
                    className="h-5 w-5 rounded border-slate-300 text-blue-600"
                  />
                  Tampilkan
                </label>
              </div>

              <div className="space-y-4">
                {/* Auto Google Maps Business Search -> Review Link */}
                <div className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 sm:p-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-blue-950 sm:text-sm">
                      <Search className="h-4 w-4 text-blue-600" />
                      Cari Usaha di Google Maps (Otomatis Dapat Link Review)
                    </div>
                    <p className="mt-0.5 text-[11px] text-blue-800/80">
                      Cukup ketik nama usaha + kota Anda, lalu klik hasil yang sesuai — link Google
                      Review langsung terisi otomatis tanpa ribet!
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={placeQuery}
                      onChange={(e) => setPlaceQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleSearchPlaces();
                        }
                      }}
                      placeholder={
                        current.businessName
                          ? `Misal: ${current.businessName} Surabaya`
                          : "Ketik nama usaha + kota..."
                      }
                      className="min-w-0 flex-1 rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      disabled={placeSearching}
                      onClick={() => handleSearchPlaces()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 sm:text-sm"
                    >
                      {placeSearching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      Cari
                    </button>
                  </div>

                  {current.businessName && !placeQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlaceQuery(current.businessName);
                        handleSearchPlaces(current.businessName);
                      }}
                      className="text-[11px] font-bold text-blue-700 hover:underline"
                    >
                      Cari otomatis &quot;{current.businessName}&quot; di Google Maps →
                    </button>
                  )}

                  {placeError && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      {placeError}
                      {!placeConfigured && (
                        <div className="mt-1">
                          Atau cari Place ID manual di{" "}
                          <a
                            href="https://developers.google.com/maps/documentation/javascript/examples/places-placeid-finder"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-blue-700 underline"
                          >
                            Google Place ID Finder
                          </a>
                          .
                        </div>
                      )}
                    </div>
                  )}

                  {placeResults.length > 0 && (
                    <div className="divide-y divide-blue-100 overflow-hidden rounded-xl border border-blue-200 bg-white">
                      {placeResults.map((place) => (
                        <button
                          key={place.placeId}
                          type="button"
                          onClick={() => {
                            updateCurrent({
                              googleReviewUrl: place.reviewUrl,
                              ...(current.mapsUrl ? {} : { mapsUrl: place.mapsUrl }),
                              ...(current.address ? {} : { address: place.address }),
                            });
                            setPlaceResults([]);
                            setToast(
                              `Link Google Review "${place.name}" berhasil diisi! Jangan lupa klik Simpan Perubahan.`
                            );
                            setTimeout(() => setToast(""), 4500);
                          }}
                          className="flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-blue-50"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-extrabold text-slate-900 sm:text-sm">
                                {place.name}
                              </span>
                              {place.rating !== null && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  ★ {place.rating.toFixed(1)}
                                  {place.reviewCount > 0 ? ` (${place.reviewCount})` : ""}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-start gap-1 text-[11px] text-slate-500">
                              <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                              <span className="line-clamp-2">{place.address}</span>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white">
                            Pilih
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Link Google Review Bisnis Anda
                  </label>
                  <input
                    type="url"
                    value={current.googleReviewUrl}
                    onChange={(e) => updateCurrent({ googleReviewUrl: e.target.value })}
                    placeholder="https://g.page/r/xxxxxxxx/review"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    Tips: Buka <strong>Google Business Profile</strong> Anda → pilih menu{" "}
                    <strong>Minta Ulasan (Ask for reviews)</strong> → salin tautannya ke sini.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Teks pada Tombol Review
                  </label>
                  <input
                    type="text"
                    value={current.googleReviewText}
                    onChange={(e) => updateCurrent({ googleReviewText: e.target.value })}
                    placeholder="Beri Ulasan Bintang 5 di Google"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                {/* Direct Redirect Mode (PRO) */}
                <div className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/50 px-4 py-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      Mode Direct Redirect (1-Tap Langsung ke Google Review)
                      {!isPro && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Crown className="h-2.5 w-2.5" /> PRO
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Jika aktif, pelanggan yang tap kartu langsung diarahkan ke link Google Review
                      tanpa mampir ke halaman Hub.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!isPro}
                    checked={isPro && current.directReviewMode}
                    onChange={(e) => updateCurrent({ directReviewMode: e.target.checked })}
                    className="h-5 w-5 rounded border-slate-300 text-amber-600 disabled:opacity-40"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB NEW: PROMO & QRIS (Banner Promo unlocked for BASIC; QRIS = PRO; Voucher Auto & Loyalty = BUSINESS) */}
          {activeTab === "promo" && (
            <div className="space-y-6">
              <>
                  {/* Promo Banner Section */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                          <Tag className="h-4 w-4 text-amber-600" />
                          Banner Promo / Voucher Kasir
                        </h2>
                        <p className="text-xs text-slate-500">
                          Tampil mencolok di bagian atas kartu untuk menarik ulasan atau promo
                          khusus.
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={current.showPromo}
                          onChange={(e) => updateCurrent({ showPromo: e.target.checked })}
                          className="h-5 w-5 rounded border-slate-300 text-blue-600"
                        />
                        Tampilkan
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Judul Promo
                        </label>
                        <input
                          type="text"
                          value={current.promoTitle}
                          onChange={(e) => updateCurrent({ promoTitle: e.target.value })}
                          placeholder="Contoh: Diskon 10% Khusus Hari Ini!"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Kode Voucher (Opsional)
                        </label>
                        <input
                          type="text"
                          value={current.promoCode}
                          onChange={(e) =>
                            updateCurrent({ promoCode: e.target.value.toUpperCase() })
                          }
                          placeholder="Contoh: REVIEW10"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Keterangan Promo
                      </label>
                      <input
                        type="text"
                        value={current.promoText}
                        onChange={(e) => updateCurrent({ promoText: e.target.value })}
                        placeholder="Tunjukkan ulasan Google Anda ke kasir untuk klaim diskon."
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                      />
                    </div>

                    {/* Auto-Apply Voucher Discount in Online Checkout (BUSINESS) */}
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                          Diskon Voucher Otomatis di Checkout Online (Opsional)
                          {!isBiz && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                              <Crown className="h-2.5 w-2.5" /> BUSINESS
                            </span>
                          )}
                        </div>
                        {!isBiz && (
                          <button
                            type="button"
                            onClick={() => setUpgradeModalTarget("BUSINESS")}
                            className="text-[11px] font-bold text-indigo-700 underline"
                          >
                            Upgrade ke BUSINESS
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-indigo-900/80">
                        Jika Kode Voucher diisi di atas dan Tipe Diskon diaktifkan, pelanggan dapat
                        memasukkan kode voucher tersebut di keranjang belanja untuk langsung mendapat
                        potongan harga.
                      </p>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                            Tipe Diskon
                          </label>
                          <select
                            disabled={!isBiz}
                            value={isBiz ? current.promoDiscountType : "NONE"}
                            onChange={(e) =>
                              updateCurrent({
                                promoDiscountType: e.target.value as "NONE" | "PERCENT" | "NOMINAL",
                              })
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                          >
                            <option value="NONE">Tidak Aktif (Info Saja)</option>
                            <option value="PERCENT">Persen (%)</option>
                            <option value="NOMINAL">Potongan Rupiah (Rp)</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                            {current.promoDiscountType === "PERCENT"
                              ? "Nilai Diskon (%)"
                              : "Nominal Diskon (Rp)"}
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            disabled={!isBiz || current.promoDiscountType === "NONE"}
                            value={current.promoDiscountValue > 0 ? String(current.promoDiscountValue) : ""}
                            onChange={(e) => {
                              const raw = parseInt(e.target.value.replace(/\D/g, ""), 10) || 0;
                              const maxVal = current.promoDiscountType === "PERCENT" ? 100 : 100000000;
                              updateCurrent({
                                promoDiscountValue: Math.max(0, Math.min(maxVal, raw)),
                              });
                            }}
                            placeholder={current.promoDiscountType === "PERCENT" ? "10" : "5000"}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                            Minimal Belanja (Rp)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            disabled={!isBiz || current.promoDiscountType === "NONE"}
                            value={current.promoMinOrder > 0 ? String(current.promoMinOrder) : ""}
                            onChange={(e) => {
                              const raw = parseInt(e.target.value.replace(/\D/g, ""), 10) || 0;
                              updateCurrent({
                                promoMinOrder: Math.max(0, Math.min(100000000, raw)),
                              });
                            }}
                            placeholder="0 (tanpa minimal)"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Loyalty Stamp Card (PRO & BUSINESS) */}
                  <div className="space-y-3 border-t border-slate-200 pt-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-base font-bold text-slate-900">
                          <Award className="h-4 w-4 text-amber-600" />
                          Kartu Stamp &amp; Member Digital
                          {!isPro && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              <Crown className="h-2.5 w-2.5" /> PRO
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          Kelola stamp pelanggan via tab <strong>Member</strong> di Dashboard (PRO)
                          atau otomatis tiap transaksi POS/QRIS (BUSINESS).
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          disabled={!isPro}
                          checked={isPro && current.enableLoyalty}
                          onChange={(e) => updateCurrent({ enableLoyalty: e.target.checked })}
                          className="h-5 w-5 rounded border-slate-300 text-indigo-600 disabled:opacity-40"
                        />
                        Aktifkan
                      </label>
                    </div>

                    {isPro && current.enableLoyalty && (
                      <div className="grid gap-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                            Target Stamp (2 – 50)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={current.loyaltyTarget > 0 ? String(current.loyaltyTarget) : ""}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, "");
                              const raw = digits ? parseInt(digits, 10) : 0;
                              updateCurrent({
                                loyaltyTarget: Math.min(50, raw),
                              });
                            }}
                            onBlur={() => {
                              if (current.loyaltyTarget < 2) {
                                updateCurrent({ loyaltyTarget: 10 });
                              }
                            }}
                            placeholder="10"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                            Hadiah Saat Penuh
                          </label>
                          <input
                            type="text"
                            value={current.loyaltyReward}
                            onChange={(e) => updateCurrent({ loyaltyReward: e.target.value })}
                            placeholder="Gratis 1 Kopi Pilihan"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                            Min. Belanja per Stamp (Rp)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={current.loyaltyMinOrder > 0 ? String(current.loyaltyMinOrder) : ""}
                            onChange={(e) => {
                              const raw = parseInt(e.target.value.replace(/\D/g, ""), 10) || 0;
                              updateCurrent({
                                loyaltyMinOrder: Math.max(0, Math.min(100000000, raw)),
                              });
                            }}
                            placeholder="0 (setiap transaksi)"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* QRIS & Bank Section (PRO) */}
                  <div className="space-y-4 border-t border-slate-200 pt-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="flex flex-wrap items-center gap-1.5 text-base font-bold text-slate-900">
                          <Wallet className="h-4 w-4 text-blue-600" />
                          Pembayaran QRIS &amp; Rekening Toko
                          {!isPro && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              <Crown className="h-2.5 w-2.5" /> PRO
                            </span>
                          )}
                        </h2>
                        <p className="text-xs text-slate-500">
                          Pelanggan dapat membuka QRIS atau menyalin nomor rekening dengan 1 klik.
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          disabled={!isPro}
                          checked={isPro && current.showPayment}
                          onChange={(e) => updateCurrent({ showPayment: e.target.checked })}
                          className="h-5 w-5 rounded border-slate-300 text-blue-600 disabled:opacity-40"
                        />
                        Tampilkan
                      </label>
                    </div>

                    {!isPro ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                        <span>
                          Pembayaran QRIS &amp; Rekening Toko tersedia mulai paket{" "}
                          <strong>TapTic PRO</strong>.
                        </span>
                        <button
                          type="button"
                          onClick={() => setUpgradeModalTarget("PRO")}
                          className="inline-flex items-center gap-1 font-bold text-amber-700 underline"
                        >
                          <Crown className="h-3.5 w-3.5" /> Upgrade ke PRO
                        </button>
                      </div>
                    ) : (
                      <>

                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                        {current.qrisImageUrl ? (
                          <img
                            src={current.qrisImageUrl}
                            alt="QRIS"
                            className="h-full w-full object-contain p-1"
                          />
                        ) : (
                          <QrCode className="h-8 w-8 text-slate-300" />
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                          <Upload className="h-4 w-4" />
                          Unggah Gambar QRIS Toko
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setQrisDecodeMsg("");
                              const [url, decoded] = await Promise.all([
                                uploadImage(file),
                                decodeQrisFromFile(file),
                              ]);
                              if (url) {
                                updateCurrent({
                                  qrisImageUrl: url,
                                  ...(decoded ? { qrisPayload: decoded } : {}),
                                });
                                if (decoded) {
                                  setQrisDecodeMsg(
                                    "Kode QRIS otomatis terbaca! QRIS Dinamis siap digunakan untuk pemesanan katalog."
                                  );
                                } else {
                                  setQrisDecodeMsg(
                                    "Gambar QRIS tersimpan (jika ingin QRIS Dinamis otomatis, pastikan gambar QRIS jernih/tidak buram atau tempel kode QRIS manual di bawah)."
                                  );
                                }
                              }
                            }}
                          />
                        </label>
                        {current.qrisImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm({
                                title: "Hapus Foto QRIS?",
                                description:
                                  "Foto QRIS dan data QRIS Dinamis akan dihapus setelah Anda menekan Simpan Perubahan.",
                                confirmLabel: "Ya, Hapus QRIS",
                                variant: "danger",
                                icon: "trash",
                                onConfirm: () => updateCurrent({ qrisImageUrl: "", qrisPayload: "" }),
                              })
                            }
                            className="ml-2 text-xs text-red-600 hover:underline"
                          >
                            Hapus QRIS
                          </button>
                        )}
                        <p className="text-xs text-slate-400">
                          Unggah foto QRIS statis Anda — sistem otomatis membaca datanya agar bisa
                          menjadi <strong>QRIS Dinamis</strong> (nominal terisi otomatis saat
                          pelanggan pesan katalog).
                        </p>
                        {qrisDecodeMsg && (
                          <p className="text-xs font-medium text-emerald-700">{qrisDecodeMsg}</p>
                        )}
                      </div>
                    </div>

                    {/* Dynamic QRIS Payload Status / Manual Input */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">
                          Data QRIS Dinamis (Otomatis terisi dari foto QRIS)
                        </label>
                        {isValidQrisPayload(current.qrisPayload) ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            QRIS Dinamis Aktif ✓
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            Belum Terdeteksi
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={current.qrisPayload}
                        onChange={(e) => updateCurrent({ qrisPayload: e.target.value.trim() })}
                        placeholder="000201010211... (otomatis terisi saat upload gambar QRIS yang jelas)"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-[11px] outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Nama Bank / E-Wallet
                        </label>
                        <input
                          type="text"
                          value={current.bankName}
                          onChange={(e) => updateCurrent({ bankName: e.target.value })}
                          placeholder="Contoh: BCA / Mandiri / DANA"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Nomor Rekening / HP
                        </label>
                        <input
                          type="text"
                          value={current.bankAccountNumber}
                          onChange={(e) => updateCurrent({ bankAccountNumber: e.target.value })}
                          placeholder="1234567890"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Atas Nama
                        </label>
                        <input
                          type="text"
                          value={current.bankAccountHolder}
                          onChange={(e) => updateCurrent({ bankAccountHolder: e.target.value })}
                          placeholder="PT / Nama Pemilik"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                      </>
                    )}
                  </div>
                </>
            </div>
          )}

          {/* TAB 3: WI-FI (1 SSID untuk BASIC, Multi Wi-Fi hingga 10 SSID untuk PRO/BUSINESS) */}
          {activeTab === "wifi" && (
            <div className="space-y-5">
              <>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {isPro ? "Wi-Fi Toko / Kafe (Multi Wi-Fi)" : "Wi-Fi Toko / Kafe (1 SSID)"}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {isPro
                          ? "Tambahkan hingga 10 jaringan Wi-Fi (misal: Lantai 1, Lantai 2, Outdoor). Pelanggan bisa salin password 1 klik atau scan QR Wi-Fi."
                          : "Paket BASIC mendukung 1 jaringan Wi-Fi lengkap dengan salin password 1 klik & QR Wi-Fi."}
                      </p>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={current.showWifi}
                        onChange={(e) => updateCurrent({ showWifi: e.target.checked })}
                        className="h-5 w-5 rounded border-slate-300 text-blue-600"
                      />
                      Tampilkan
                    </label>
                  </div>

                  <div className="space-y-3">
                    {current.wifiNetworks.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                        Belum ada jaringan Wi-Fi. Klik tombol di bawah untuk menambahkan Wi-Fi
                        pertama Anda.
                      </div>
                    ) : (
                      current.wifiNetworks.map((wifi, idx) => (
                        <div
                          key={wifi.id || idx}
                          className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 text-[11px] font-extrabold text-white">
                                {idx + 1}
                              </span>
                              <span className="text-xs font-extrabold text-slate-800">
                                {wifi.label || wifi.ssid || `Jaringan Wi-Fi #${idx + 1}`}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {wifi.ssid.trim() && (
                                <button
                                  type="button"
                                  onClick={() => setWifiQrItem(wifi)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                                >
                                  <QrCode className="h-3.5 w-3.5" /> QR Wi-Fi
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const next = current.wifiNetworks.filter((_, i) => i !== idx);
                                  updateCurrent({ wifiNetworks: next });
                                }}
                                title="Hapus Wi-Fi"
                                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                                Area / Label (Opsional)
                              </label>
                              <input
                                type="text"
                                value={wifi.label}
                                onChange={(e) => {
                                  const next = [...current.wifiNetworks];
                                  next[idx] = { ...next[idx], label: e.target.value };
                                  updateCurrent({ wifiNetworks: next });
                                }}
                                placeholder="Contoh: Lantai 1 / Indoor / Outdoor"
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                                Nama Wi-Fi (SSID) *
                              </label>
                              <input
                                type="text"
                                value={wifi.ssid}
                                onChange={(e) => {
                                  const next = [...current.wifiNetworks];
                                  next[idx] = { ...next[idx], ssid: e.target.value };
                                  updateCurrent({ wifiNetworks: next });
                                }}
                                placeholder="Contoh: KopiSenja_Lt1"
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                              />
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                                Keamanan Jaringan
                              </label>
                              <select
                                value={wifi.security}
                                onChange={(e) => {
                                  const next = [...current.wifiNetworks];
                                  next[idx] = {
                                    ...next[idx],
                                    security: e.target.value as "WPA" | "WEP" | "nopass",
                                  };
                                  updateCurrent({ wifiNetworks: next });
                                }}
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                              >
                                <option value="WPA">WPA / WPA2 / WPA3 (Umum)</option>
                                <option value="WEP">WEP</option>
                                <option value="nopass">Tanpa Password (Terbuka)</option>
                              </select>
                            </div>
                            {wifi.security !== "nopass" && (
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                                  Password Wi-Fi
                                </label>
                                <input
                                  type="text"
                                  value={wifi.password}
                                  onChange={(e) => {
                                    const next = [...current.wifiNetworks];
                                    next[idx] = { ...next[idx], password: e.target.value };
                                    updateCurrent({ wifiNetworks: next });
                                  }}
                                  placeholder="Masukkan password Wi-Fi"
                                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    )}

                    {current.wifiNetworks.length < maxWifi ? (
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrent({
                            wifiNetworks: [
                              ...current.wifiNetworks,
                              {
                                id: `wifi-${Date.now()}`,
                                label: "",
                                ssid: "",
                                password: "",
                                security: "WPA",
                              },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-50"
                      >
                        <Plus className="h-4 w-4" /> Tambah Jaringan Wi-Fi (
                        {current.wifiNetworks.length}/{maxWifi})
                      </button>
                    ) : !isPro ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                        <span>
                          Paket BASIC dibatasi <strong>1 jaringan Wi-Fi (1 SSID)</strong>. Ingin
                          Multi Wi-Fi (Lantai 1, Lantai 2, Outdoor)?
                        </span>
                        <button
                          type="button"
                          onClick={() => setUpgradeModalTarget("PRO")}
                          className="inline-flex items-center gap-1 font-bold text-amber-700 underline"
                        >
                          <Crown className="h-3.5 w-3.5" /> Upgrade ke PRO (hingga 10 SSID)
                        </button>
                      </div>
                    ) : null}
                  </div>
                </>
            </div>
          )}

          {/* TAB 4: SOSMED & KONTAK */}
          {activeTab === "socials" && (
            <div className="space-y-6">
              {/* Kontak & Lokasi */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Kontak WhatsApp & Lokasi</h2>
                    <p className="text-xs text-slate-500">
                      Memudahkan pelanggan chat WA atau buka petunjuk arah Maps.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={current.showContact}
                      onChange={(e) => updateCurrent({ showContact: e.target.checked })}
                      className="h-5 w-5 rounded border-slate-300 text-blue-600"
                    />
                    Tampilkan
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Nomor WhatsApp (Awali 08 atau 62)
                    </label>
                    <input
                      type="tel"
                      value={current.whatsappNumber}
                      onChange={(e) => updateCurrent({ whatsappNumber: e.target.value })}
                      placeholder="081234567890"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Link Google Maps Lokasi
                    </label>
                    <input
                      type="url"
                      value={current.mapsUrl}
                      onChange={(e) => updateCurrent({ mapsUrl: e.target.value })}
                      placeholder="https://maps.app.goo.gl/..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Pesan Otomatis WhatsApp
                    </label>
                    <input
                      type="text"
                      value={current.whatsappMessage}
                      onChange={(e) => updateCurrent({ whatsappMessage: e.target.value })}
                      placeholder="Halo, saya ingin bertanya..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Alamat Singkat
                    </label>
                    <input
                      type="text"
                      value={current.address}
                      onChange={(e) => updateCurrent({ address: e.target.value })}
                      placeholder="Jl. Sudirman No. 12, Jakarta"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Akun Sosial Media */}
              <div className="space-y-4 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Akun Sosial Media & Link</h2>
                    <p className="text-xs text-slate-500">
                      Pilih platform lalu cukup ketik <strong>username</strong> akun Anda — link
                      dibuat otomatis!
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={current.showSocials}
                      onChange={(e) => updateCurrent({ showSocials: e.target.checked })}
                      className="h-5 w-5 rounded border-slate-300 text-blue-600"
                    />
                    Tampilkan
                  </label>
                </div>

                <div className="space-y-3">
                  {current.socials.map((item, idx) => {
                    const cfg = getPlatformConfig(item.platform);
                    const handleValue = extractSocialHandle(item.platform, item.url);
                    const previewUrl = buildSocialUrl(item.platform, handleValue);

                    return (
                      <div
                        key={idx}
                        className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          {/* Platform icon + selector (+ inline delete on mobile) */}
                          <div className="flex items-center gap-2 sm:w-48">
                            <SocialIcon platform={item.platform} size="sm" />
                            <select
                              value={item.platform}
                              onChange={(e) => {
                                const nextPlatform = e.target.value;
                                const next = [...current.socials];
                                const cleanHandle = extractSocialHandle(nextPlatform, handleValue);
                                next[idx] = {
                                  platform: nextPlatform,
                                  url: buildSocialUrl(nextPlatform, cleanHandle),
                                  label: buildDefaultSocialLabel(nextPlatform, cleanHandle),
                                };
                                updateCurrent({ socials: next });
                              }}
                              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                            >
                              {SOCIAL_PLATFORMS.map((p) => (
                                <option key={p.value} value={p.value}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                askConfirm({
                                  title: "Hapus Akun Sosial Media?",
                                  description: `Tautan ${cfg.name}${item.label ? ` (${item.label})` : ""} akan dihapus dari daftar sosial media Anda.`,
                                  confirmLabel: "Ya, Hapus",
                                  variant: "danger",
                                  icon: "trash",
                                  onConfirm: () => {
                                    const next = current.socials.filter((_, i) => i !== idx);
                                    updateCurrent({ socials: next });
                                  },
                                })
                              }
                              title="Hapus akun ini"
                              className="flex shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-red-600 hover:bg-red-50 sm:hidden"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Template Username / Domain Input */}
                          <div className="flex flex-1 items-center overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
                            {cfg.prefix && (
                              <span className="max-w-[125px] shrink-0 truncate select-none border-r border-slate-200 bg-slate-100 px-2 py-2 text-[11px] font-medium text-slate-500 sm:max-w-none sm:px-2.5 sm:text-xs">
                                {cfg.prefix}
                              </span>
                            )}
                            <input
                              type="text"
                              value={handleValue}
                              onChange={(e) => {
                                const rawVal = e.target.value;
                                const next = [...current.socials];
                                next[idx] = {
                                  ...next[idx],
                                  url: rawVal,
                                  label:
                                    cfg.mode === "username"
                                      ? buildDefaultSocialLabel(item.platform, rawVal)
                                      : next[idx].label || cfg.name,
                                };
                                updateCurrent({ socials: next });
                              }}
                              placeholder={cfg.placeholder}
                              className="w-full min-w-0 bg-transparent px-3 py-2 text-xs text-slate-900 outline-none"
                            />
                          </div>

                          {/* Delete button (desktop) */}
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm({
                                title: "Hapus Akun Sosial Media?",
                                description: `Tautan ${cfg.name}${item.label ? ` (${item.label})` : ""} akan dihapus dari daftar sosial media Anda.`,
                                confirmLabel: "Ya, Hapus",
                                variant: "danger",
                                icon: "trash",
                                onConfirm: () => {
                                  const next = current.socials.filter((_, i) => i !== idx);
                                  updateCurrent({ socials: next });
                                },
                              })
                            }
                            title="Hapus akun ini"
                            className="hidden items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-red-600 hover:bg-red-50 sm:flex"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Optional custom label for URL platforms or preview for username platforms */}
                        {cfg.mode === "url" ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-medium text-slate-500">
                              Nama Tombol:
                            </span>
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) => {
                                const next = [...current.socials];
                                next[idx] = { ...next[idx], label: e.target.value };
                                updateCurrent({ socials: next });
                              }}
                              placeholder={`Misal: Pesan via ${cfg.name}`}
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs outline-none focus:border-blue-500"
                            />
                          </div>
                        ) : (
                          previewUrl && (
                            <p className="truncate text-[11px] text-slate-500">
                              Link otomatis:{" "}
                              <span className="font-mono text-blue-600">{previewUrl}</span>
                            </p>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>

                {current.socials.length < maxSocials ? (
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent({
                        socials: [
                          ...current.socials,
                          { platform: "instagram", label: "", url: "" },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4" /> Tambah Akun Sosmed
                    {!isPro && (
                      <span className="text-slate-400">
                        ({current.socials.length}/{maxSocials})
                      </span>
                    )}
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                    <span>
                      Paket BASIC dibatasi maksimal <strong>{maxSocials} akun sosmed</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() => setUpgradeModalTarget("PRO")}
                      className="inline-flex items-center gap-1 font-bold text-amber-700 underline"
                    >
                      <Crown className="h-3.5 w-3.5" /> Upgrade ke PRO (Unlimited)
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: KATALOG PRODUK / MENU */}
          {activeTab === "catalog" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Katalog Produk & Menu</h2>
                  <p className="text-xs text-slate-500">
                    Tampilkan menu makanan/minuman atau produk unggulan lengkap dengan harga.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={current.showCatalog}
                    onChange={(e) => updateCurrent({ showCatalog: e.target.checked })}
                    className="h-5 w-5 rounded border-slate-300 text-blue-600"
                  />
                  Tampilkan
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Judul Bagian Katalog
                </label>
                <input
                  type="text"
                  value={current.catalogTitle}
                  onChange={(e) => updateCurrent({ catalogTitle: e.target.value })}
                  placeholder="Katalog Produk & Menu"
                  className="w-full max-w-md rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Online Ordering & Table Number Settings (BUSINESS) */}
              <div className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-900">
                      <ShoppingBag className="h-4 w-4 text-indigo-600" />
                      Aktifkan Pemesanan via Katalog &amp; QRIS Dinamis
                      {!isBiz && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                          <Crown className="h-2.5 w-2.5" /> BUSINESS
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Pelanggan bisa masukkan menu ke keranjang, bayar pakai QRIS Dinamis, pesanan
                      masuk ke tab <strong>Pesanan</strong> &amp; <strong>Kasir POS</strong>, dan
                      pelanggan bisa memantau statusnya.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!isBiz}
                    checked={isBiz && current.enableOrdering}
                    onChange={(e) => updateCurrent({ enableOrdering: e.target.checked })}
                    className="h-5 w-5 rounded border-slate-300 text-indigo-600 disabled:opacity-40"
                  />
                </div>

                {isBiz && current.enableOrdering && (
                  <div className="space-y-3 border-t border-blue-200/60 pt-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                          <QrCode className="h-3.5 w-3.5 text-amber-600" />
                          Kode Unik Nominal QRIS (+Rp 1 s/d Rp 99)
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Menambahkan angka unik acak di belakang nominal QRIS agar kasir mudah
                          membedakan pembayaran saat pesanan ramai.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={current.enableUniqueCode}
                        onChange={(e) => updateCurrent({ enableUniqueCode: e.target.checked })}
                        className="h-5 w-5 rounded border-slate-300 text-amber-600"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                          <Utensils className="h-3.5 w-3.5 text-indigo-600" />
                          Aktifkan Fitur No. Meja (Opsional — Cocok untuk Kafe/Resto)
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Pelanggan dapat memilih nomor meja saat pesan, atau scan QR khusus per
                          meja.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={current.enableTableNumber}
                        onChange={(e) => updateCurrent({ enableTableNumber: e.target.checked })}
                        className="h-5 w-5 rounded border-slate-300 text-indigo-600"
                      />
                    </div>

                    {current.enableTableNumber && (
                      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="text-xs font-semibold text-slate-700">
                            Jumlah Meja:
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={200}
                            value={current.tableCount}
                            onChange={(e) =>
                              updateCurrent({
                                tableCount: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
                              })
                            }
                            className="w-20 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold"
                          />
                          <span className="text-[11px] text-slate-500">
                            Klik nomor meja di bawah untuk unduh QR khusus meja:
                          </span>
                        </div>
                        <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pt-1">
                          {Array.from(
                            { length: Math.min(current.tableCount || 10, 50) },
                            (_, idx) => idx + 1
                          ).map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => setTableQrNumber(num)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <QrCode className="h-3 w-3" /> Meja {num}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {current.products.map((prod, idx) => (
                  <div
                    key={idx}
                    className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                          {prod.imageUrl ? (
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ShoppingBag className="h-5 w-5 text-slate-300" />
                          )}
                        </div>
                        <div>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                            <Upload className="h-3.5 w-3.5" />
                            Foto Produk
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const url = await uploadImage(file);
                                if (url) {
                                  const next = [...current.products];
                                  next[idx] = { ...next[idx], imageUrl: url };
                                  updateCurrent({ products: next });
                                }
                              }}
                            />
                          </label>
                          {prod.imageUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...current.products];
                                next[idx] = { ...next[idx], imageUrl: "" };
                                updateCurrent({ products: next });
                              }}
                              className="ml-2 text-xs text-red-600 hover:underline"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          askConfirm({
                            title: "Hapus Produk dari Katalog?",
                            description: `Produk "${prod.name || "Tanpa Nama"}" akan dihapus dari katalog menu & Kasir POS Anda.`,
                            confirmLabel: "Ya, Hapus Produk",
                            variant: "danger",
                            icon: "trash",
                            onConfirm: () => {
                              const next = current.products.filter((_, i) => i !== idx);
                              updateCurrent({ products: next });
                            },
                          })
                        }
                        title="Hapus produk"
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input
                        type="text"
                        value={prod.name}
                        onChange={(e) => {
                          const next = [...current.products];
                          next[idx] = { ...next[idx], name: e.target.value };
                          updateCurrent({ products: next });
                        }}
                        placeholder="Nama Produk / Menu *"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={prod.category}
                        onChange={(e) => {
                          const next = [...current.products];
                          next[idx] = { ...next[idx], category: e.target.value };
                          updateCurrent({ products: next });
                        }}
                        placeholder="Kategori (misal: Kopi)"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={prod.price > 0 ? String(prod.price) : ""}
                        onChange={(e) => {
                          const raw = parseInt(e.target.value.replace(/\D/g, ""), 10) || 0;
                          const next = [...current.products];
                          next[idx] = { ...next[idx], price: raw };
                          updateCurrent({ products: next });
                        }}
                        placeholder="Harga Jual (Rp)"
                        title="Harga Jual ke Pelanggan (Rp)"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={(prod.costPrice ?? 0) > 0 ? String(prod.costPrice) : ""}
                        onChange={(e) => {
                          const raw = parseInt(e.target.value.replace(/\D/g, ""), 10) || 0;
                          const next = [...current.products];
                          next[idx] = {
                            ...next[idx],
                            costPrice: raw,
                          };
                          updateCurrent({ products: next });
                        }}
                        placeholder="Modal / HPP (Opsional)"
                        title="Harga Modal / HPP per porsi untuk hitung Laba Bersih di Laporan POS"
                        className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
                      />
                    </div>

                    <input
                      type="text"
                      value={prod.description}
                      onChange={(e) => {
                        const next = [...current.products];
                        next[idx] = { ...next[idx], description: e.target.value };
                        updateCurrent({ products: next });
                      }}
                      placeholder="Deskripsi singkat produk..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />

                    <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
                      <label className="inline-flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={prod.isAvailable}
                          onChange={(e) => {
                            const next = [...current.products];
                            next[idx] = { ...next[idx], isAvailable: e.target.checked };
                            updateCurrent({ products: next });
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        Tersedia (Stok Ada)
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={prod.isFeatured}
                          onChange={(e) => {
                            const next = [...current.products];
                            next[idx] = { ...next[idx], isFeatured: e.target.checked };
                            updateCurrent({ products: next });
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-amber-500"
                        />
                        Menu Favorit / Best Seller
                      </label>

                      {/* Optional Auto-Stock */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-500">Stok:</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={prod.stock === null || prod.stock === undefined ? "" : String(prod.stock)}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, "");
                            const next = [...current.products];
                            const val = digits === "" ? null : parseInt(digits, 10);
                            next[idx] = {
                              ...next[idx],
                              stock: val,
                              isAvailable: val === 0 ? false : true,
                            };
                            updateCurrent({ products: next });
                          }}
                          placeholder="∞ Unlimited"
                          className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs outline-none focus:border-blue-500"
                        />
                        {prod.stock !== null && prod.stock !== undefined && prod.stock <= 5 && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              prod.stock === 0
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {prod.stock === 0 ? "Habis" : `Menipis (${prod.stock})`}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Product Variants / Toppings Editor */}
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-700">
                          Varian &amp; Topping Menu ({prod.variants?.length || 0} grup)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...current.products];
                            const groups = [...(prod.variants || [])];
                            const gid = `grp-${Date.now()}-${groups.length + 1}`;
                            groups.push({
                              id: gid,
                              name: "Pilihan Varian",
                              required: true,
                              multiple: false,
                              options: [
                                { id: `${gid}-1`, label: "Regular", priceDelta: 0 },
                                { id: `${gid}-2`, label: "Large", priceDelta: 5000 },
                              ],
                            });
                            next[idx] = { ...next[idx], variants: groups };
                            updateCurrent({ products: next });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          <Plus className="h-3 w-3" /> Tambah Grup Varian
                        </button>
                      </div>

                      {(prod.variants || []).map((grp, gIdx) => (
                        <div
                          key={grp.id || gIdx}
                          className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={grp.name}
                              onChange={(e) => {
                                const next = [...current.products];
                                const groups = [...(prod.variants || [])];
                                groups[gIdx] = { ...groups[gIdx], name: e.target.value };
                                next[idx] = { ...next[idx], variants: groups };
                                updateCurrent({ products: next });
                              }}
                              placeholder="Nama grup (misal: Suhu, Ukuran, Topping)"
                              className="min-w-[140px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                            />
                            <label className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                              <input
                                type="checkbox"
                                checked={grp.required}
                                onChange={(e) => {
                                  const next = [...current.products];
                                  const groups = [...(prod.variants || [])];
                                  groups[gIdx] = { ...groups[gIdx], required: e.target.checked };
                                  next[idx] = { ...next[idx], variants: groups };
                                  updateCurrent({ products: next });
                                }}
                              />
                              Wajib
                            </label>
                            <label className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                              <input
                                type="checkbox"
                                checked={grp.multiple}
                                onChange={(e) => {
                                  const next = [...current.products];
                                  const groups = [...(prod.variants || [])];
                                  groups[gIdx] = { ...groups[gIdx], multiple: e.target.checked };
                                  next[idx] = { ...next[idx], variants: groups };
                                  updateCurrent({ products: next });
                                }}
                              />
                              Pilih Banyak
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...current.products];
                                const groups = (prod.variants || []).filter((_, i) => i !== gIdx);
                                next[idx] = { ...next[idx], variants: groups };
                                updateCurrent({ products: next });
                              }}
                              className="rounded p-1 text-red-500 hover:bg-red-50"
                              title="Hapus grup varian"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {grp.options.map((opt, oIdx) => (
                              <div key={opt.id || oIdx} className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={opt.label}
                                  onChange={(e) => {
                                    const next = [...current.products];
                                    const groups = [...(prod.variants || [])];
                                    const opts = [...groups[gIdx].options];
                                    opts[oIdx] = { ...opts[oIdx], label: e.target.value };
                                    groups[gIdx] = { ...groups[gIdx], options: opts };
                                    next[idx] = { ...next[idx], variants: groups };
                                    updateCurrent({ products: next });
                                  }}
                                  placeholder="Pilihan (misal: Dingin / Keju)"
                                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                                />
                                <div className="flex items-center rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs">
                                  <span className="mr-1 text-slate-400">+Rp</span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={opt.priceDelta > 0 ? String(opt.priceDelta) : ""}
                                    onChange={(e) => {
                                      const raw = parseInt(e.target.value.replace(/\D/g, ""), 10) || 0;
                                      const next = [...current.products];
                                      const groups = [...(prod.variants || [])];
                                      const opts = [...groups[gIdx].options];
                                      opts[oIdx] = {
                                        ...opts[oIdx],
                                        priceDelta: raw,
                                      };
                                      groups[gIdx] = { ...groups[gIdx], options: opts };
                                      next[idx] = { ...next[idx], variants: groups };
                                      updateCurrent({ products: next });
                                    }}
                                    placeholder="0"
                                    className="w-16 outline-none"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...current.products];
                                    const groups = [...(prod.variants || [])];
                                    groups[gIdx] = {
                                      ...groups[gIdx],
                                      options: groups[gIdx].options.filter((_, i) => i !== oIdx),
                                    };
                                    next[idx] = { ...next[idx], variants: groups };
                                    updateCurrent({ products: next });
                                  }}
                                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-500"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...current.products];
                                const groups = [...(prod.variants || [])];
                                const opts = [
                                  ...groups[gIdx].options,
                                  {
                                    id: `${grp.id}-${Date.now()}-${groups[gIdx].options.length + 1}`,
                                    label: "",
                                    priceDelta: 0,
                                  },
                                ];
                                groups[gIdx] = { ...groups[gIdx], options: opts };
                                next[idx] = { ...next[idx], variants: groups };
                                updateCurrent({ products: next });
                              }}
                              className="text-[11px] font-semibold text-blue-600 hover:underline"
                            >
                              + Tambah Pilihan
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {current.products.length < maxProducts ? (
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent({
                      products: [
                        ...current.products,
                        {
                          name: "",
                          category: "Umum",
                          price: 0,
                          costPrice: 0,
                          description: "",
                          imageUrl: "",
                          isAvailable: true,
                          isFeatured: false,
                          stock: null,
                          variants: [],
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" /> Tambah Produk / Menu
                  {!isPro && (
                    <span className="text-slate-400">
                      ({current.products.length}/{maxProducts})
                    </span>
                  )}
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <span>
                    Paket BASIC dibatasi maksimal <strong>{maxProducts} item katalog</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => setUpgradeModalTarget("PRO")}
                    className="inline-flex items-center gap-1 font-bold text-amber-700 underline"
                  >
                    <Crown className="h-3.5 w-3.5" /> Upgrade ke PRO (Unlimited Katalog)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 6B: MEMBER STAMP LOYALTY (PRO & BUSINESS) */}
          {activeTab === "member" && (
            <div>
              {!isPro ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-white">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-extrabold text-amber-950">
                    Kartu Stamp &amp; Member Digital Khusus Paket PRO ke Atas
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs text-amber-800">
                    Beri stamp digital cukup pakai No. HP pelanggan, biarkan pelanggan cek progres
                    stamp di halaman kartu Anda, dan tukar hadiah langsung dari HP!
                  </p>
                  <button
                    type="button"
                    onClick={() => setUpgradeModalTarget("PRO")}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-600"
                  >
                    <Crown className="h-4 w-4" /> Upgrade ke TapTic PRO Sekarang
                  </button>
                </div>
              ) : (
                <PosLoyaltyTab card={{ id: current.id }} active embedded />
              )}
            </div>
          )}

          {/* TAB 6C: KOTAK MASUK FORMULIR WEBSITE (PRO & BUSINESS) */}
          {activeTab === "inbox" && (
            <div>
              {!isPro ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-600 text-white">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-extrabold text-amber-950">
                    Kotak Masuk Formulir Website Khusus Paket PRO ke Atas
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs text-amber-800">
                    Terima pesan reservasi, konsultasi, dan permintaan penawaran dari formulir
                    website Anda langsung di Dashboard Owner &amp; Email.
                  </p>
                  <button
                    type="button"
                    onClick={() => setUpgradeModalTarget("PRO")}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    <Crown className="h-4 w-4" /> Upgrade ke TapTic PRO Sekarang
                  </button>
                </div>
              ) : (
                <OwnerInboxTab
                  cardId={current.id}
                  onUnreadCountChange={(cnt) => setUnreadInboxCount(cnt)}
                />
              )}
            </div>
          )}

          {/* TAB 7: PESANAN MASUK (BUSINESS) */}
          {activeTab === "orders" && (
            <div>
              {!isBiz ? (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-extrabold text-indigo-950">
                    Self-Ordering, QRIS Dinamis &amp; Kasir POS Khusus Paket BUSINESS
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs text-indigo-900/80">
                    Terima pesanan langsung dari kartu meja, tampilkan QRIS Dinamis dengan nominal
                    otomatis, kelola Kasir POS, PIN Karyawan, Tutup Shift, dan Laporan Laba Bersih.
                  </p>
                  <button
                    type="button"
                    onClick={() => setUpgradeModalTarget("BUSINESS")}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    <Crown className="h-4 w-4" /> Upgrade ke TapTic BUSINESS Sekarang
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <span className="text-xs font-bold text-slate-700">
                      Layar Tambahan (Khusus BUSINESS):
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/kds/${current.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-amber-600"
                      >
                        <Utensils className="h-3.5 w-3.5" /> Layar Dapur (KDS)
                        <ExternalLink className="h-3 w-3 opacity-80" />
                      </Link>
                      <Link
                        href={`/queue/${current.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                      >
                        <Eye className="h-3.5 w-3.5" /> Layar Antrean TV
                        <ExternalLink className="h-3 w-3 opacity-80" />
                      </Link>
                    </div>
                  </div>
                  <OwnerOrdersTab
                    cardId={current.id}
                    businessName={current.businessName}
                    onPendingCountChange={setPendingOrdersCount}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Floating Toast / Error Pill (always visible near thumb on mobile) */}
      {(toast || error) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-4">
          {toast ? (
            <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg sm:text-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{toast}</span>
            </div>
          ) : (
            <div className="pointer-events-auto max-w-md rounded-2xl border border-red-200 bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg sm:text-sm">
              {error}
            </div>
          )}
        </div>
      )}

      {/* Sticky Save Footer (hidden on Orders, Inbox & Member tabs which auto-save) */}
      {activeTab !== "orders" && activeTab !== "member" && activeTab !== "inbox" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200/90 bg-white/95 px-3 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.08)] backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 sm:px-3">
            <p className="hidden text-xs text-slate-500 sm:block">
              {isDirty ? (
                <span className="font-semibold text-amber-700">
                  Ada perubahan yang belum disimpan — klik Simpan Perubahan sebelum keluar.
                </span>
              ) : (
                "Setiap perubahan langsung tampil di halaman kartu publik Anda."
              )}
            </p>
            <button
              type="button"
              disabled={saving || uploading}
              onClick={handleSave}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.99] hover:bg-blue-700 disabled:opacity-60 sm:w-auto"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>
      )}

      {showQr && (
        <QrModal
          title={current.businessName || `Kartu /c/${current.slug}`}
          subtitle="Cetak atau tampilkan QR ini di meja kasir"
          value={`${origin}/c/${publicSlug}`}
          onClose={() => setShowQr(false)}
        />
      )}

      {tableQrNumber !== null && (
        <QrModal
          title={`QR Meja ${tableQrNumber} — ${current.businessName}`}
          subtitle="Pelanggan yang scan QR ini otomatis terisi Nomor Meja saat memesan"
          value={`${origin}/c/${publicSlug}?meja=${tableQrNumber}`}
          onClose={() => setTableQrNumber(null)}
        />
      )}

      {wifiQrItem && (
        <QrModal
          title={`QR Wi-Fi${wifiQrItem.label ? ` (${wifiQrItem.label})` : ""}: ${wifiQrItem.ssid}`}
          subtitle="Scan pakai kamera HP Android/iPhone untuk langsung terhubung ke Wi-Fi ini"
          value={buildWifiQrPayload(wifiQrItem.ssid, wifiQrItem.password, wifiQrItem.security)}
          onClose={() => setWifiQrItem(null)}
        />
      )}

      {upgradeModalTarget && (
        <UpgradePlanModal
          cardId={current.id}
          cardSlug={current.slug}
          businessName={current.businessName}
          currentPlan={effectivePlan}
          defaultTarget={upgradeModalTarget}
          onClose={() => setUpgradeModalTarget(null)}
          onPlanActivated={(plan, planExpiresAt) => {
            updateCurrent({ plan, planExpiresAt });
            setToast(`Paket TapTic ${plan} berhasil diaktifkan otomatis!`);
            setTimeout(() => setToast(""), 5000);
          }}
        />
      )}

      {confirmModalElement}
    </div>
  );
}
