import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { isRevenueStatus } from "@/lib/pos";
import { sendShiftClosingEmail } from "@/lib/email";

const closeShiftSchema = z.object({
  closingCash: z.number().int().min(0).max(1_000_000_000),
  notes: z.string().trim().max(300).optional().default(""),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; shiftId: string }> }
) {
  const { id, shiftId } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;
  const { card } = access;

  const shift = await prisma.posShift.findFirst({
    where: { id: shiftId, cardId: id, status: "OPEN" },
  });
  if (!shift) {
    return NextResponse.json({ error: "Shift aktif tidak ditemukan" }, { status: 404 });
  }

  const parsed = closeShiftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tutup shift tidak valid" },
      { status: 400 }
    );
  }

  const orders = await prisma.order.findMany({
    where: {
      cardId: id,
      status: { notIn: ["PENDING_PAYMENT", "CANCELLED"] },
      OR: [
        { paidAt: { gte: shift.openedAt } },
        { paidAt: null, createdAt: { gte: shift.openedAt } },
      ],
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

  const expectedCash = shift.openingCash + cashSales;
  const closingCash = parsed.data.closingCash;
  const variance = closingCash - expectedCash;
  const closedAt = new Date();

  const claimed = await prisma.posShift.updateMany({
    where: { id: shift.id, status: "OPEN" },
    data: {
      closingCash,
      expectedCash,
      cashSales,
      nonCashSales,
      totalSales,
      totalProfit,
      orderCount,
      variance,
      notes: parsed.data.notes,
      status: "CLOSED",
      closedAt,
    },
  });

  if (claimed.count === 0) {
    return NextResponse.json({ error: "Shift ini sudah ditutup sebelumnya" }, { status: 409 });
  }

  const closedShift = await prisma.posShift.findUnique({ where: { id: shift.id } });
  if (!closedShift) {
    return NextResponse.json({ error: "Shift tidak ditemukan" }, { status: 404 });
  }

  // Automatically email the Shift Closing Report to the card's Owner email (non-blocking)
  if (card.ownerId) {
    prisma.user
      .findUnique({ where: { id: card.ownerId }, select: { email: true } })
      .then((owner) => {
        if (!owner?.email) return;
        return sendShiftClosingEmail({
          toEmail: owner.email,
          businessName: card.businessName,
          subdomain: card.subdomain || card.customSlug || "",
          cashierName: closedShift.cashierName,
          openedAt: closedShift.openedAt,
          closedAt,
          openingCash: closedShift.openingCash,
          cashSales,
          nonCashSales,
          totalSales,
          totalProfit,
          expectedCash,
          closingCash,
          variance,
          orderCount,
          notes: parsed.data.notes,
        });
      })
      .catch((err) => console.error("Shift closing email error:", err));
  }

  return NextResponse.json({ shift: closedShift });
}
