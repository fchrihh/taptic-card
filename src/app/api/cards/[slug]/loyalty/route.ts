import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isCardBusiness } from "@/lib/plans";
import { normalizeLoyaltyPhone } from "@/lib/loyalty";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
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

  if (!card || card.status !== "ACTIVE" || !isCardBusiness(card) || !card.enableLoyalty) {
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
