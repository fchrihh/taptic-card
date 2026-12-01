export const PLAN_LIMITS = {
  BASIC: {
    maxSocials: 2,
    maxProducts: 5,
    allowWifi: false,
    allowPremiumThemes: false,
    allowHideBranding: false,
    allowStats: false,
    allowCustomFavicon: false,
  },
  PRO: {
    maxSocials: 999,
    maxProducts: 999,
    allowWifi: true,
    allowPremiumThemes: true,
    allowHideBranding: true,
    allowStats: true,
    allowCustomFavicon: true,
  },
} as const;

export const TRIAL_DAYS = 30;

export function isCardPro(card: {
  plan?: string | null;
  planExpiresAt?: Date | string | null;
}): boolean {
  if (card.plan !== "PRO") return false;
  if (!card.planExpiresAt) return true; // Lifetime PRO
  const expires =
    typeof card.planExpiresAt === "string"
      ? new Date(card.planExpiresAt)
      : card.planExpiresAt;
  return expires.getTime() > Date.now();
}

export function getPlanRemainingDays(planExpiresAt?: Date | string | null): number | null {
  if (!planExpiresAt) return null;
  const expires =
    typeof planExpiresAt === "string" ? new Date(planExpiresAt) : planExpiresAt;
  const diffMs = expires.getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function buildUpgradeWhatsAppUrl(slug: string, businessName: string): string {
  const adminWa = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "6281234567890").replace(/\D/g, "");
  const message = `Halo Admin TapTic, saya ingin upgrade/perpanjang paket *TapTic PRO* untuk kartu:\n\n• Usaha: ${businessName || "-"}\n• Kode Kartu: /c/${slug}\n\nMohon info paket & pembayarannya ya!`;
  return `https://wa.me/${adminWa}?text=${encodeURIComponent(message)}`;
}
