import Link from "next/link";
import { redirect } from "next/navigation";
import { Crown, Lock, ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildUpgradeWhatsAppUrl, isCardBusiness, isCardPro } from "@/lib/plans";
import { isValidQrisPayload } from "@/lib/qris";
import { parseVariants } from "@/lib/variants";
import { parseWifiNetworks } from "@/lib/wifi";
import { parseWebsiteConfig } from "@/lib/website";
import WebsiteBuilder from "@/components/website/WebsiteBuilder";
import type { PublicCardData } from "@/components/PublicCardView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Website Builder — TapTic",
  robots: { index: false, follow: false },
};

export default async function BuilderPage({
  params,
}: {
  params: Promise<{ cardId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { cardId } = await params;
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: {
      socials: { orderBy: { sortOrder: "asc" } },
      products: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    redirect("/dashboard");
  }

  if (!isCardPro(card)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            Website Builder Khusus Paket PRO ke Atas
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Bangun website &amp; landing page usaha sendiri lengkap dengan 12 template spesifik,
            custom subdomain SEO, galeri, artikel blog, FAQ, dan katalog pemesanan.
          </p>
          <a
            href={buildUpgradeWhatsAppUrl(card.slug, card.businessName)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-white hover:bg-amber-600"
          >
            <Crown className="h-4 w-4" /> Upgrade ke TapTic PRO via WhatsApp
          </a>
          <div>
            <Link
              href="/dashboard"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isBiz = isCardBusiness(card);

  const publicData: PublicCardData = {
    slug: card.customSlug || card.slug,
    businessName: card.businessName,
    tagline: card.tagline,
    description: card.description,
    logoUrl: card.logoUrl,
    accentColor: card.accentColor,
    theme: (card.theme === "dark" || card.theme === "warm" ? card.theme : "clean") as
      | "clean"
      | "dark"
      | "warm",
    hideBranding: card.hideBranding,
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
    enableLoyalty: card.enableLoyalty,
    loyaltyTarget: card.loyaltyTarget,
    loyaltyReward: card.loyaltyReward,
    loyaltyMinOrder: card.loyaltyMinOrder,
    showHours: card.showHours,
    openTime: card.openTime,
    closeTime: card.closeTime,
    openDays: card.openDays,
    showPayment: card.showPayment,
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
    initialTable: "",
    showWifi: card.showWifi,
    wifiSsid: card.wifiSsid,
    wifiPassword: card.wifiPassword,
    wifiSecurity: card.wifiSecurity,
    wifiNetworks: parseWifiNetworks(
      card.wifiList,
      card.wifiSsid,
      card.wifiPassword,
      card.wifiSecurity
    ),
    showContact: card.showContact,
    whatsappNumber: card.whatsappNumber,
    whatsappMessage: card.whatsappMessage,
    address: card.address,
    mapsUrl: card.mapsUrl,
    showSocials: card.showSocials,
    showCatalog: card.showCatalog,
    catalogTitle: card.catalogTitle,
    socials: card.socials.map((s) => ({
      id: s.id,
      platform: s.platform,
      label: s.label,
      url: s.url,
    })),
    products: card.products.map((p) => ({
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
    })),
  };

  const initialConfig = parseWebsiteConfig(card.websiteConfig, card.businessName, card.tagline);

  return (
    <WebsiteBuilder
      cardId={card.id}
      card={publicData}
      initialSubdomain={card.subdomain || ""}
      initialCustomDomain={card.customDomain || ""}
      isBusiness={isBiz}
      initialSeo={{
        seoTitle: card.seoTitle,
        seoDescription: card.seoDescription,
        seoKeywords: card.seoKeywords,
      }}
      initialEnableWebsite={card.enableWebsite}
      initialConfig={initialConfig}
      dashboardHref={session.role === "ADMIN" ? "/admin" : "/dashboard"}
    />
  );
}
