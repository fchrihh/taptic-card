import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const orderCode = code.trim().toUpperCase();

  const existing = await prisma.order.findUnique({
    where: { orderCode },
    select: { id: true, status: true, paymentNotifiedAt: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  if (existing.status !== "PENDING_PAYMENT") {
    return NextResponse.json({
      ok: true,
      alreadyConfirmed: true,
      status: existing.status,
      paymentNotifiedAt: existing.paymentNotifiedAt?.toISOString() || new Date().toISOString(),
    });
  }

  const now = new Date();
  await prisma.order.update({
    where: { id: existing.id },
    data: { paymentNotifiedAt: now },
  });

  return NextResponse.json({
    ok: true,
    paymentNotifiedAt: now.toISOString(),
  });
}
