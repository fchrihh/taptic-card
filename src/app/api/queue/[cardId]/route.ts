import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isCardBusiness } from "@/lib/plans";

export async function GET(
  _request: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  const { cardId } = await context.params;
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    select: {
      id: true,
      status: true,
      plan: true,
      planExpiresAt: true,
      businessName: true,
      logoUrl: true,
    },
  });

  if (!card || card.status !== "ACTIVE" || !isCardBusiness(card)) {
    return NextResponse.json({ error: "Layar antrean tidak tersedia" }, { status: 404 });
  }

  const since = new Date(Date.now() - 12 * 60 * 60 * 1000);
  const orders = await prisma.order.findMany({
    where: {
      cardId: card.id,
      status: { in: ["CONFIRMED", "PREPARING", "READY"] },
      createdAt: { gte: since },
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      orderCode: true,
      customerName: true,
      tableNumber: true,
      orderType: true,
      status: true,
      updatedAt: true,
    },
    take: 40,
  });

  return NextResponse.json({
    orders: orders.map((o) => ({
      ...o,
      updatedAt: o.updatedAt.toISOString(),
    })),
  });
}
