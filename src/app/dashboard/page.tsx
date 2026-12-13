import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildUpgradeWhatsAppUrl, getEffectivePlan, getPlanRemainingDays, isCardPro } from "@/lib/plans";
import { sendProExpiryReminderEmail } from "@/lib/email";
import { parseVariants } from "@/lib/variants";
import { parseWifiNetworks } from "@/lib/wifi";
import OwnerDashboard, { OwnerCardData } from "@/components/OwnerDashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ activated?: string; sub_order?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const params = await searchParams;

  const cards = await prisma.card.findMany({
    where: { ownerId: session.userId },
    orderBy: { createdAt: "desc" },
    include: {
      socials: { orderBy: { sortOrder: "asc" } },
      products: { orderBy: { sortOrder: "asc" } },
    },
  });

  // Trigger non-blocking H-7 / H-3 PRO expiry email reminders when owner visits Dashboard
  if (session.email) {
    const now = Date.now();
    for (const c of cards) {
      if (!isCardPro(c) || !c.planExpiresAt) continue;
      const daysLeft = getPlanRemainingDays(c.planExpiresAt);
      if (daysLeft === null || daysLeft <= 0 || daysLeft > 7) continue;
      const lastSentMs = c.proReminderSentAt ? c.proReminderSentAt.getTime() : 0;
      const hoursSinceLast = (now - lastSentMs) / (1000 * 60 * 60);
      // Send at H-7..4 (once), and again at H-3..1 (once after >= 48h)
      if (!lastSentMs || (daysLeft <= 3 && hoursSinceLast >= 48)) {
        const tier = getEffectivePlan(c) === "BUSINESS" ? "BUSINESS" : "PRO";
        prisma.card
          .update({ where: { id: c.id }, data: { proReminderSentAt: new Date() } })
          .then(() =>
            sendProExpiryReminderEmail({
              toEmail: session.email,
              ownerName: session.name,
              businessName: c.businessName,
              slug: c.customSlug || c.slug,
              remainingDays: daysLeft,
              renewWaUrl: buildUpgradeWhatsAppUrl(c.slug, c.businessName, tier),
              planName: tier,
            })
          )
          .catch(() => {});
      }
    }
  }

  const serialized: OwnerCardData[] = cards.map((c) => ({
    id: c.id,
    slug: c.slug,
    customSlug: c.customSlug || "",
    subdomain: c.subdomain || "",
    seoTitle: c.seoTitle,
    seoDescription: c.seoDescription,
    seoKeywords: c.seoKeywords,
    status: c.status,
    plan: c.plan,
    planExpiresAt: c.planExpiresAt ? c.planExpiresAt.toISOString() : null,
    hideBranding: c.hideBranding,
    businessName: c.businessName,
    tagline: c.tagline,
    description: c.description,
    logoUrl: c.logoUrl,
    accentColor: c.accentColor,
    theme: (c.theme === "dark" || c.theme === "warm" ? c.theme : "clean") as
      | "clean"
      | "dark"
      | "warm",
    showGoogleReview: c.showGoogleReview,
    directReviewMode: c.directReviewMode,
    googleReviewUrl: c.googleReviewUrl,
    googleReviewText: c.googleReviewText,
    showPromo: c.showPromo,
    promoTitle: c.promoTitle,
    promoText: c.promoText,
    promoCode: c.promoCode,
    promoDiscountType: (c.promoDiscountType === "PERCENT" || c.promoDiscountType === "NOMINAL"
      ? c.promoDiscountType
      : "NONE") as "NONE" | "PERCENT" | "NOMINAL",
    promoDiscountValue: c.promoDiscountValue,
    promoMinOrder: c.promoMinOrder,
    enableLoyalty: c.enableLoyalty,
    loyaltyTarget: c.loyaltyTarget,
    loyaltyReward: c.loyaltyReward,
    loyaltyMinOrder: c.loyaltyMinOrder,
    showHours: c.showHours,
    openTime: c.openTime,
    closeTime: c.closeTime,
    openDays: c.openDays,
    showPayment: c.showPayment,
    qrisImageUrl: c.qrisImageUrl,
    qrisPayload: c.qrisPayload,
    bankName: c.bankName,
    bankAccountNumber: c.bankAccountNumber,
    bankAccountHolder: c.bankAccountHolder,
    enableOrdering: c.enableOrdering,
    enableTableNumber: c.enableTableNumber,
    enableUniqueCode: c.enableUniqueCode,
    tableCount: c.tableCount,
    showWifi: c.showWifi,
    wifiSsid: c.wifiSsid,
    wifiPassword: c.wifiPassword,
    wifiSecurity: (c.wifiSecurity === "WEP" || c.wifiSecurity === "nopass"
      ? c.wifiSecurity
      : "WPA") as "WPA" | "WEP" | "nopass",
    wifiNetworks: parseWifiNetworks(c.wifiList, c.wifiSsid, c.wifiPassword, c.wifiSecurity),
    showContact: c.showContact,
    whatsappNumber: c.whatsappNumber,
    whatsappMessage: c.whatsappMessage,
    address: c.address,
    mapsUrl: c.mapsUrl,
    showSocials: c.showSocials,
    showCatalog: c.showCatalog,
    catalogTitle: c.catalogTitle,
    viewsCount: c.viewsCount,
    reviewClicks: c.reviewClicks,
    whatsappClicks: c.whatsappClicks,
    socialClicks: c.socialClicks,
    mapsClicks: c.mapsClicks,
    socials: c.socials.map((s) => ({
      platform: s.platform,
      label: s.label,
      url: s.url,
    })),
    products: c.products.map((p) => ({
      name: p.name,
      category: p.category,
      price: p.price,
      costPrice: p.costPrice ?? 0,
      description: p.description,
      imageUrl: p.imageUrl,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
      stock: p.stock ?? null,
      variants: parseVariants(p.variants),
    })),
  }));

  return (
    <OwnerDashboard
      initialCards={serialized}
      userName={session.name}
      userRole={session.role}
      justActivatedSlug={params.activated}
      initialSubOrderId={params.sub_order}
    />
  );
}
