import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, Ban } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isCardBusiness, isCardPro, PLAN_LIMITS } from "@/lib/plans";
import { isValidQrisPayload } from "@/lib/qris";
import { parseVariants } from "@/lib/variants";
import { parseWifiNetworks } from "@/lib/wifi";
import { safeJsonLdStringify, sanitizeHttpUrl } from "@/lib/security";
import CardActivationForm from "@/components/CardActivationForm";
import PublicCardView, { PublicCardData } from "@/components/PublicCardView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const card = await prisma.card.findFirst({
    where: { OR: [{ slug }, { customSlug: slug }, { subdomain: slug }] },
    select: {
      status: true,
      plan: true,
      planExpiresAt: true,
      slug: true,
      customSlug: true,
      subdomain: true,
      seoTitle: true,
      seoDescription: true,
      seoKeywords: true,
      businessName: true,
      tagline: true,
      description: true,
      logoUrl: true,
    },
  });

  if (!card) {
    return {
      title: "Kartu Tidak Ditemukan — TapTic",
    };
  }

  if (card.status === "UNACTIVATED") {
    return {
      title: "Aktivasi Kartu — TapTic",
    };
  }

  if (card.status === "DISABLED") {
    return {
      title: "Kartu Sedang Nonaktif — TapTic",
    };
  }

  const isPro = isCardPro(card);
  const isBiz = isCardBusiness(card);
  const businessName = card.businessName.trim() || "Kartu Bisnis";
  const tagline = card.tagline.trim();
  const defaultTitle = tagline ? `${businessName} — ${tagline}` : businessName;
  const title = isPro && card.seoTitle.trim() ? card.seoTitle.trim() : defaultTitle;
  const description =
    isPro && card.seoDescription.trim()
      ? card.seoDescription.trim()
      : card.description.trim() || tagline || `Halaman resmi ${businessName}`;
  const keywords =
    isPro && card.seoKeywords.trim()
      ? card.seoKeywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean)
      : undefined;
  const iconUrl = isPro && card.logoUrl.trim() ? card.logoUrl.trim() : "/favicon-taptic.png";

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    icons: {
      icon: iconUrl,
      shortcut: iconUrl,
      apple: iconUrl,
    },
    openGraph: {
      title,
      description,
      ...(card.logoUrl.trim() ? { images: [card.logoUrl.trim()] } : {}),
    },
  };
}

export default async function CardSlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ meja?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const initialTable = (query.meja || "").trim();

  const card = await prisma.card.findFirst({
    where: { OR: [{ slug }, { customSlug: slug }, { subdomain: slug }] },
    include: {
      socials: { orderBy: { sortOrder: "asc" } },
      products: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!card) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-slate-400" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Kartu Tidak Ditemukan</h1>
          <p className="mt-2 text-sm text-slate-500">
            Tautan kartu <span className="font-mono font-semibold">/c/{slug}</span> tidak terdaftar
            di sistem kami.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  // If card has NOT been activated yet -> show Activation Page directly!
  if (card.status === "UNACTIVATED") {
    const session = await getSession();
    return (
      <CardActivationForm
        initialSlug={card.slug}
        isLoggedIn={Boolean(session)}
        loggedInEmail={session?.email || ""}
      />
    );
  }

  // If card is temporarily disabled
  if (card.status === "DISABLED") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <Ban className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Kartu Sedang Nonaktif</h1>
          <p className="mt-2 text-sm text-slate-500">
            Kartu bisnis ini sedang dinonaktifkan sementara oleh pemilik atau administrator.
          </p>
        </div>
      </div>
    );
  }

  const isPro = isCardPro(card);
  const isBiz = isCardBusiness(card);

  // PRO Feature: Direct 1-Tap Redirect straight to Google Review (only safe http/https URLs)
  const safeRedirectUrl = sanitizeHttpUrl(card.googleReviewUrl);
  if (isPro && card.directReviewMode && safeRedirectUrl) {
    await prisma.card
      .update({
        where: { id: card.id },
        data: {
          viewsCount: { increment: 1 },
          reviewClicks: { increment: 1 },
        },
      })
      .catch(() => {});
    redirect(safeRedirectUrl);
  }

  const publicData: PublicCardData = {
    slug: card.slug,
    businessName: card.businessName,
    tagline: card.tagline,
    description: card.description,
    logoUrl: card.logoUrl,
    accentColor: card.accentColor,
    theme: (isPro && (card.theme === "dark" || card.theme === "warm")
      ? card.theme
      : "clean") as "clean" | "dark" | "warm",
    hideBranding: isPro && card.hideBranding,
    showGoogleReview: card.showGoogleReview,
    googleReviewUrl: card.googleReviewUrl,
    googleReviewText: card.googleReviewText,
    showPromo: card.showPromo,
    promoTitle: card.promoTitle,
    promoText: card.promoText,
    promoCode: card.promoCode,
    promoDiscountType: (isBiz &&
    (card.promoDiscountType === "PERCENT" || card.promoDiscountType === "NOMINAL")
      ? card.promoDiscountType
      : "NONE") as "NONE" | "PERCENT" | "NOMINAL",
    promoDiscountValue: isBiz ? card.promoDiscountValue : 0,
    promoMinOrder: isBiz ? card.promoMinOrder : 0,
    enableLoyalty: isPro && card.enableLoyalty,
    loyaltyTarget: card.loyaltyTarget,
    loyaltyReward: card.loyaltyReward,
    loyaltyMinOrder: card.loyaltyMinOrder,
    showHours: isPro && card.showHours,
    openTime: card.openTime,
    closeTime: card.closeTime,
    openDays: card.openDays,
    showPayment: isPro && card.showPayment,
    qrisImageUrl: card.qrisImageUrl,
    hasDynamicQris: isBiz && isValidQrisPayload(card.qrisPayload),
    bankName: card.bankName,
    bankAccountNumber: card.bankAccountNumber,
    bankAccountHolder: card.bankAccountHolder,
    enableOrdering: isBiz && card.enableOrdering,
    enableTableNumber: isBiz && card.enableOrdering && card.enableTableNumber,
    enableUniqueCode: isBiz && card.enableOrdering && card.enableUniqueCode,
    taxPercent: card.taxPercent,
    serviceChargePercent: card.serviceChargePercent,
    tableCount: card.tableCount,
    initialTable,
    showWifi: card.showWifi,
    wifiSsid: card.wifiSsid,
    wifiPassword: card.wifiPassword,
    wifiSecurity: card.wifiSecurity,
    wifiNetworks: parseWifiNetworks(
      card.wifiList,
      card.wifiSsid,
      card.wifiPassword,
      card.wifiSecurity
    ).slice(0, isPro ? PLAN_LIMITS.PRO.maxWifi : PLAN_LIMITS.BASIC.maxWifi),
    showContact: card.showContact,
    whatsappNumber: card.whatsappNumber,
    whatsappMessage: card.whatsappMessage,
    address: card.address,
    mapsUrl: card.mapsUrl,
    showSocials: card.showSocials,
    showCatalog: card.showCatalog,
    catalogTitle: card.catalogTitle,
    socials: (isPro ? card.socials : card.socials.slice(0, PLAN_LIMITS.BASIC.maxSocials)).map(
      (s) => ({
        id: s.id,
        platform: s.platform,
        label: s.label,
        url: s.url,
      })
    ),
    products: (isPro ? card.products : card.products.slice(0, PLAN_LIMITS.BASIC.maxProducts)).map(
      (p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        description: p.description,
        imageUrl: p.imageUrl,
        isAvailable: p.isAvailable,
        isFeatured: p.isFeatured,
        stock: p.stock ?? null,
        variants: parseVariants(p.variants),
      })
    ),
  };

  const jsonLd = isPro
    ? {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: card.businessName || "Kartu Bisnis",
        description: card.seoDescription || card.description || card.tagline,
        ...(card.address ? { address: card.address } : {}),
        ...(card.logoUrl ? { image: card.logoUrl } : {}),
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
        />
      )}
      <PublicCardView card={publicData} />
    </>
  );
}
