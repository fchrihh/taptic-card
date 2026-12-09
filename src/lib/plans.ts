export type PlanTier = "BASIC" | "PRO" | "BUSINESS";

export const PLAN_LIMITS = {
  BASIC: {
    maxSocials: 2,
    maxProducts: 5,
    maxWifi: 1,
    allowWifi: true,
    allowPromo: true,
    allowPremiumThemes: false,
    allowHideBranding: false,
    allowStats: false,
    allowCustomFavicon: false,
    allowWebsite: false,
    allowCommercePos: false,
  },
  PRO: {
    maxSocials: 999,
    maxProducts: 999,
    maxWifi: 10,
    allowWifi: true,
    allowPromo: true,
    allowPremiumThemes: true,
    allowHideBranding: true,
    allowStats: true,
    allowCustomFavicon: true,
    allowWebsite: true,
    allowCommercePos: false,
  },
  BUSINESS: {
    maxSocials: 999,
    maxProducts: 999,
    maxWifi: 10,
    allowWifi: true,
    allowPromo: true,
    allowPremiumThemes: true,
    allowHideBranding: true,
    allowStats: true,
    allowCustomFavicon: true,
    allowWebsite: true,
    allowCommercePos: true,
  },
} as const;

export const TRIAL_DAYS = 30;

export function getEffectivePlan(card: {
  plan?: string | null;
  planExpiresAt?: Date | string | null;
}): PlanTier {
  const raw = (card.plan || "BASIC").toUpperCase();
  if (raw !== "PRO" && raw !== "BUSINESS") return "BASIC";
  if (card.planExpiresAt) {
    const expires =
      typeof card.planExpiresAt === "string"
        ? new Date(card.planExpiresAt)
        : card.planExpiresAt;
    if (expires.getTime() <= Date.now()) {
      return "BASIC";
    }
  }
  return raw === "BUSINESS" ? "BUSINESS" : "PRO";
}

/** True for PRO or BUSINESS (Branding, Wi-Fi, Analytics, Website Builder + SEO) */
export function isCardPro(card: {
  plan?: string | null;
  planExpiresAt?: Date | string | null;
}): boolean {
  const tier = getEffectivePlan(card);
  return tier === "PRO" || tier === "BUSINESS";
}

/** True ONLY for BUSINESS (Self-Ordering QRIS Dinamis, Voucher, Kasir POS, Shift & HPP) */
export function isCardBusiness(card: {
  plan?: string | null;
  planExpiresAt?: Date | string | null;
}): boolean {
  return getEffectivePlan(card) === "BUSINESS";
}

export function getPlanRemainingDays(planExpiresAt?: Date | string | null): number | null {
  if (!planExpiresAt) return null;
  const expires =
    typeof planExpiresAt === "string" ? new Date(planExpiresAt) : planExpiresAt;
  const diffMs = expires.getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function buildUpgradeWhatsAppUrl(
  slug: string,
  businessName: string,
  targetPlan: "PRO" | "BUSINESS" = "PRO"
): string {
  const adminWa = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "6281234567890").replace(/\D/g, "");
  const planLabel = targetPlan === "BUSINESS" ? "TapTic BUSINESS (POS & QRIS)" : "TapTic PRO";
  const message = `Halo Admin TapTic, saya ingin upgrade/perpanjang paket *${planLabel}* untuk kartu:\n\n• Usaha: ${businessName || "-"}\n• Kode Kartu: /c/${slug}\n\nMohon info paket & pembayarannya ya!`;
  return `https://wa.me/${adminWa}?text=${encodeURIComponent(message)}`;
}
