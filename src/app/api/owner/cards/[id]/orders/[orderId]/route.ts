import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { awardLoyaltyStampIfEligible } from "@/lib/loyalty";

const patchSchema = z
  .object({
    status: z
      .enum(["PENDING_PAYMENT", "CONFIRMED", "PREPARING", "READY", "COMPLETED", "CANCELLED"])
      .optional(),
    paymentMethod: z.enum(["CASH", "QRIS", "TRANSFER", "CARD"]).optional(),
    paymentBreakdown: z.string().max(300).optional(),
    cashReceived: z.number().int().min(0).max(1_000_000_000).optional(),
    notes: z.string().max(300).optional(),
  })
  .refine(
    (d) =>
      d.status ||
      d.paymentMethod ||
      d.paymentBreakdown !== undefined ||
      d.cashReceived !== undefined ||
      d.notes !== undefined,
    {
      message: "Tidak ada perubahan",
    }
  );

const PAID_STATUSES = new Set(["CONFIRMED", "PREPARING", "READY", "COMPLETED"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; orderId: string }> }
) {
  const { id, orderId } = await context.params;
  const auth = await requirePosAccess(id);
  if (!auth.ok) return auth.response;

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  }

  const existing = await prisma.order.findFirst({
    where: { id: orderId, cardId: id },
    include: { items: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  const { status, paymentMethod, paymentBreakdown, cashReceived, notes } = parsed.data;
  const alreadyPaid = existing.paidAt !== null;

  const data: {
    status?: string;
    paymentMethod?: string;
    paymentBreakdown?: string;
    cashReceived?: number;
    changeAmount?: number;
    totalAmount?: number;
    uniqueCode?: number;
    paidAt?: Date;
    notes?: string;
  } = {};

  if (notes !== undefined) data.notes = notes.trim().slice(0, 300);
  if (paymentBreakdown !== undefined) data.paymentBreakdown = paymentBreakdown.trim().slice(0, 300);

  let totalAmount = existing.totalAmount;

  // Unique code only makes sense for QRIS. Drop it if payment is switched to another method before paid.
  if (paymentMethod && paymentMethod !== "QRIS" && existing.uniqueCode > 0 && !alreadyPaid) {
    totalAmount = existing.totalAmount - existing.uniqueCode;
    data.totalAmount = totalAmount;
    data.uniqueCode = 0;
  }

  if (paymentMethod) data.paymentMethod = paymentMethod;

  const effectiveMethod = paymentMethod || existing.paymentMethod;
  if (effectiveMethod === "CASH" && cashReceived !== undefined) {
    const received = cashReceived > 0 ? cashReceived : totalAmount;
    if (received < totalAmount) {
      return NextResponse.json(
        { error: "Uang yang diterima kurang dari total tagihan" },
        { status: 400 }
      );
    }
    data.cashReceived = received;
    data.changeAmount = received - totalAmount;
  } else if (paymentMethod && paymentMethod !== "CASH") {
    data.cashReceived = 0;
    data.changeAmount = 0;
  }

  if (status) {
    data.status = status;
    if (!alreadyPaid && PAID_STATUSES.has(status)) {
      data.paidAt = new Date();
    }
  }

  let justMarkedPaid = false;
  if (status && !alreadyPaid && PAID_STATUSES.has(status)) {
    const claimedPaid = await prisma.order.updateMany({
      where: { id: orderId, paidAt: null },
      data: { paidAt: new Date() },
    });
    justMarkedPaid = claimedPaid.count > 0;
  }

  // Automatically restore product stock when transitioning a non-cancelled order to CANCELLED
  if (status === "CANCELLED" && existing.status !== "CANCELLED" && existing.items.length > 0) {
    const claimedCancel = await prisma.order.updateMany({
      where: { id: orderId, status: { not: "CANCELLED" } },
      data: { status: "CANCELLED" },
    });
    if (claimedCancel.count > 0) {
      for (const item of existing.items) {
        if (!item.productId || item.quantity <= 0) continue;
        await prisma.productItem
          .updateMany({
            where: { id: item.productId, stock: { not: null } },
            data: {
              stock: { increment: item.quantity },
              isAvailable: true,
            },
          })
          .catch(() => {});
      }
    }
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      ...data,
      paidAt: undefined,
    },
    include: { items: true },
  });

  if (justMarkedPaid && updated.customerPhone) {
    awardLoyaltyStampIfEligible({
      cardId: id,
      phone: updated.customerPhone,
      name: updated.customerName,
      orderTotal: updated.totalAmount,
    }).catch(() => {});
  }

  return NextResponse.json({ order: updated });
}
