import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isCardPro } from "@/lib/plans";
import { normalizeLoyaltyPhone } from "@/lib/loyalty";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const limited = enforceRateLimit(request, "public-loyalty-lookup", {
    limit: 30,
    windowMs: 5 * 60 * 1000,
    message: "Terlalu banyak permintaan cek stamp. Coba lagi sebentar lagi.",
  });
  if (limited) return limited;

  const { slug } = await context.params;
  const { searchParams } = new URL(request.url);
  const rawPhone = (searchParams.get("phone") || "").trim();
  const phone = normalizeLoyaltyPhone(rawPhone);

  if (phone.length < 8) {
    return NextResponse.json(
      { error: "Masukkan nomor WhatsApp / HP yang valid (minimal 8 digit)." },
      { status: 400 }
    );
  }

  const card = await prisma.card.findFirst({
    where: { OR: [{ slug }, { customSlug: slug }, { subdomain: slug }] },
    select: {
      id: true,
      businessName: true,
      status: true,
      plan: true,
      planExpiresAt: true,
      enableLoyalty: true,
      loyaltyTarget: true,
      loyaltyReward: true,
      loyaltyMinOrder: true,
    },
  });

  if (!card || card.status !== "ACTIVE" || !isCardPro(card) || !card.enableLoyalty) {
    return NextResponse.json(
      { error: "Program Kartu Stamp tidak aktif untuk usaha ini." },
      { status: 404 }
    );
  }

  const member = await prisma.loyaltyMember.findUnique({
    where: { cardId_phone: { cardId: card.id, phone } },
  });

  return NextResponse.json({
    phone,
    target: Math.max(2, card.loyaltyTarget || 10),
    reward: card.loyaltyReward || "Gratis 1 Menu Pilihan",
    minOrder: card.loyaltyMinOrder || 0,
    member: member
      ? {
          name: member.name,
          stamps: member.stamps,
          totalStamps: member.totalStamps,
          redeemedCount: member.redeemedCount,
          lastStampAt: member.lastStampAt ? member.lastStampAt.toISOString() : null,
        }
      : {
          name: "",
          stamps: 0,
          totalStamps: 0,
          redeemedCount: 0,
          lastStampAt: null,
        },
  });
}
