import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const limited = enforceRateLimit(request, "public-confirm-payment", {
    limit: 20,
    windowMs: 5 * 60 * 1000,
    message: "Terlalu banyak permintaan konfirmasi pembayaran. Coba lagi sebentar lagi.",
  });
  if (limited) return limited;

  const { code } = await context.params;
  const orderCode = code.trim().toUpperCase();

  const existing = await prisma.order.findUnique({
    where: { orderCode },
    select: { id: true, status: true, paymentNotifiedAt: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  if (existing.status !== "PENDING_PAYMENT" || existing.paymentNotifiedAt) {
    return NextResponse.json({
      ok: true,
      alreadyConfirmed: existing.status !== "PENDING_PAYMENT",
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
