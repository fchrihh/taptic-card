import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getPosStaffSession } from "@/lib/pos-auth";
import { awardLoyaltyStampIfEligible } from "@/lib/loyalty";

const patchSchema = z
  .object({
    status: z
      .enum(["PENDING_PAYMENT", "CONFIRMED", "PREPARING", "READY", "COMPLETED", "CANCELLED"])
      .optional(),
    paymentMethod: z.enum(["CASH", "QRIS", "TRANSFER", "CARD"]).optional(),
    cashReceived: z.number().int().min(0).max(1_000_000_000).optional(),
    notes: z.string().max(400).optional(),
  })
  .refine((d) => d.status || d.paymentMethod || d.cashReceived !== undefined || d.notes !== undefined, {
    message: "Tidak ada perubahan",
  });

const PAID_STATUSES = new Set(["CONFIRMED", "PREPARING", "READY", "COMPLETED"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; orderId: string }> }
) {
  const { id, orderId } = await context.params;
  const session = await getSession();
  const card = await prisma.card.findUnique({ where: { id }, select: { ownerId: true, posPin: true } });
  if (!card) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }
  const isOwner = Boolean(session && (card.ownerId === session.userId || session.role === "ADMIN"));
  const staff = !isOwner && card.posPin.trim() ? await getPosStaffSession(id) : null;
  if (!isOwner && !staff) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  }

  const existing = await prisma.order.findFirst({ where: { id: orderId, cardId: id } });
  if (!existing) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  const { status, paymentMethod, cashReceived, notes } = parsed.data;
  const alreadyPaid = existing.paidAt !== null;

  const data: {
    status?: string;
    paymentMethod?: string;
    cashReceived?: number;
    changeAmount?: number;
    totalAmount?: number;
    uniqueCode?: number;
    paidAt?: Date;
    notes?: string;
  } = {};

  if (notes !== undefined) data.notes = notes.trim();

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

  const updated = await prisma.order.update({
    where: { id: orderId },
    data,
    include: { items: true },
  });

  if (!alreadyPaid && data.paidAt && updated.customerPhone) {
    awardLoyaltyStampIfEligible({
      cardId: id,
      phone: updated.customerPhone,
      name: updated.customerName,
      orderTotal: updated.totalAmount,
    }).catch(() => {});
  }

  return NextResponse.json({ order: updated });
}
