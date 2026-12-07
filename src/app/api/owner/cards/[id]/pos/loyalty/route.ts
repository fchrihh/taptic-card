import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { normalizeLoyaltyPhone } from "@/lib/loyalty";

const loyaltyActionSchema = z.object({
  action: z.enum(["add", "redeem"]),
  phone: z.string().trim().min(6).max(40),
  name: z.string().trim().max(120).optional(),
  count: z.number().int().min(1).max(20).optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const normalizedPhone = normalizeLoyaltyPhone(q);

  const card = await prisma.card.findUnique({
    where: { id },
    select: {
      enableLoyalty: true,
      loyaltyTarget: true,
      loyaltyReward: true,
      loyaltyMinOrder: true,
    },
  });

  const members = await prisma.loyaltyMember.findMany({
    where: {
      cardId: id,
      ...(q
        ? {
            OR: [
              { phone: { contains: normalizedPhone || q } },
              { name: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: [{ stamps: "desc" }, { updatedAt: "desc" }],
    take: 100,
  });

  return NextResponse.json({
    config: {
      enableLoyalty: card?.enableLoyalty ?? false,
      target: Math.max(2, card?.loyaltyTarget ?? 10),
      reward: card?.loyaltyReward || "Gratis 1 Menu Pilihan",
      minOrder: card?.loyaltyMinOrder ?? 0,
    },
    members,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const parsed = loyaltyActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data member tidak valid" },
      { status: 400 }
    );
  }

  const phone = normalizeLoyaltyPhone(parsed.data.phone);
  if (phone.length < 8) {
    return NextResponse.json(
      { error: "Nomor HP minimal 8 digit." },
      { status: 400 }
    );
  }

  const card = await prisma.card.findUnique({
    where: { id },
    select: { loyaltyTarget: true, loyaltyReward: true },
  });
  const target = Math.max(2, card?.loyaltyTarget ?? 10);

  if (parsed.data.action === "add") {
    const addCount = parsed.data.count ?? 1;
    const cleanName = (parsed.data.name || "").trim();
    const member = await prisma.loyaltyMember.upsert({
      where: { cardId_phone: { cardId: id, phone } },
      create: {
        cardId: id,
        phone,
        name: cleanName,
        stamps: addCount,
        totalStamps: addCount,
        lastStampAt: new Date(),
      },
      update: {
        ...(cleanName ? { name: cleanName } : {}),
        stamps: { increment: addCount },
        totalStamps: { increment: addCount },
        lastStampAt: new Date(),
      },
    });
    return NextResponse.json({ member, message: `+${addCount} stamp berhasil ditambahkan!` });
  }

  // Redeem reward
  const existing = await prisma.loyaltyMember.findUnique({
    where: { cardId_phone: { cardId: id, phone } },
  });
  if (!existing || existing.stamps < target) {
    return NextResponse.json(
      {
        error: `Stamp belum cukup untuk ditukar (butuh ${target} stamp, saat ini ${existing?.stamps ?? 0}).`,
      },
      { status: 400 }
    );
  }

  const updated = await prisma.loyaltyMember.update({
    where: { id: existing.id },
    data: {
      stamps: { decrement: target },
      redeemedCount: { increment: 1 },
    },
  });

  return NextResponse.json({
    member: updated,
    message: `Hadiah "${card?.loyaltyReward || "Gratis 1 Menu"}" berhasil ditukar!`,
  });
}
