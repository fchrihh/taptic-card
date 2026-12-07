import { prisma } from "@/lib/prisma";
import { isCardBusiness } from "@/lib/plans";

/**
 * Normalize Indonesian phone numbers to digits-only starting with 0 (e.g. "08123456789").
 */
export function normalizeLoyaltyPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) return "0" + digits.slice(2);
  if (digits.startsWith("8")) return "0" + digits;
  return digits;
}

/**
 * Automatically award +1 loyalty stamp when an order is paid, if the card has
 * BUSINESS plan + enableLoyalty + valid customer phone + meets minimum order.
 */
export async function awardLoyaltyStampIfEligible(opts: {
  cardId: string;
  phone: string;
  name?: string;
  orderTotal: number;
}): Promise<boolean> {
  const phone = normalizeLoyaltyPhone(opts.phone);
  if (phone.length < 8) return false;

  try {
    const card = await prisma.card.findUnique({
      where: { id: opts.cardId },
      select: {
        plan: true,
        planExpiresAt: true,
        enableLoyalty: true,
        loyaltyMinOrder: true,
      },
    });
    if (!card || !isCardBusiness(card) || !card.enableLoyalty) return false;
    if (card.loyaltyMinOrder > 0 && opts.orderTotal < card.loyaltyMinOrder) return false;

    const cleanName = (opts.name || "").trim().slice(0, 120);
    await prisma.loyaltyMember.upsert({
      where: { cardId_phone: { cardId: opts.cardId, phone } },
      create: {
        cardId: opts.cardId,
        phone,
        name: cleanName,
        stamps: 1,
        totalStamps: 1,
        lastStampAt: new Date(),
      },
      update: {
        ...(cleanName ? { name: cleanName } : {}),
        stamps: { increment: 1 },
        totalStamps: { increment: 1 },
        lastStampAt: new Date(),
      },
    });
    return true;
  } catch {
    return false;
  }
}
