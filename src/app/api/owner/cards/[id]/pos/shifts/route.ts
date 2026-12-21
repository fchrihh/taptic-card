import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { isRevenueStatus } from "@/lib/pos";

const openShiftSchema = z.object({
  openingCash: z.number().int().min(0).max(1_000_000_000).default(0),
  cashierName: z.string().trim().max(100).optional(),
});

async function computeShiftStats(cardId: string, since: Date) {
  const orders = await prisma.order.findMany({
    where: {
      cardId,
      status: { notIn: ["PENDING_PAYMENT", "CANCELLED"] },
      OR: [{ paidAt: { gte: since } }, { paidAt: null, createdAt: { gte: since } }],
    },
    include: { items: true },
  });

  let cashSales = 0;
  let nonCashSales = 0;
  let totalSales = 0;
  let totalProfit = 0;
  let orderCount = 0;

  for (const o of orders) {
    if (!isRevenueStatus(o.status)) continue;
    orderCount += 1;
    totalSales += o.totalAmount;
    let handledBreakdown = false;
    if (o.paymentBreakdown) {
      try {
        const parsed = JSON.parse(o.paymentBreakdown) as Record<string, number>;
        if (parsed && typeof parsed === "object") {
          for (const [method, amt] of Object.entries(parsed)) {
            const val = Number(amt) || 0;
            if (method === "CASH") cashSales += val;
            else nonCashSales += val;
          }
          handledBreakdown = true;
        }
      } catch {
        // fallback to primary method
      }
    }
    if (!handledBreakdown) {
      if (o.paymentMethod === "CASH") {
        cashSales += o.totalAmount;
      } else {
        nonCashSales += o.totalAmount;
      }
    }
    const itemsCost = o.items.reduce((sum, it) => sum + (it.costPrice || 0) * it.quantity, 0);
    const itemsRev = o.items.reduce((sum, it) => sum + it.subtotal, 0);
    totalProfit += Math.max(0, itemsRev - o.discountAmount - (o.platformFee || 0) - itemsCost);
  }

  return { cashSales, nonCashSales, totalSales, totalProfit, orderCount };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const openShift = await prisma.posShift.findFirst({
    where: { cardId: id, status: "OPEN" },
    orderBy: { openedAt: "desc" },
  });

  let activeShift = null;
  if (openShift) {
    const live = await computeShiftStats(id, openShift.openedAt);
    activeShift = {
      ...openShift,
      ...live,
      expectedCash: openShift.openingCash + live.cashSales,
    };
  }

  const history = await prisma.posShift.findMany({
    where: { cardId: id, status: "CLOSED" },
    orderBy: { closedAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ activeShift, history });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const existingOpen = await prisma.posShift.findFirst({
    where: { cardId: id, status: "OPEN" },
  });
  if (existingOpen) {
    return NextResponse.json(
      { error: "Masih ada shift kasir yang terbuka. Tutup shift sebelumnya terlebih dahulu." },
      { status: 409 }
    );
  }

  const parsed = openShiftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data modal awal tidak valid" },
      { status: 400 }
    );
  }

  const shift = await prisma.posShift.create({
    data: {
      cardId: id,
      cashierName: parsed.data.cashierName || access.session.name || "Kasir",
      openingCash: parsed.data.openingCash,
      expectedCash: parsed.data.openingCash,
      status: "OPEN",
    },
  });

  return NextResponse.json({ shift }, { status: 201 });
}
