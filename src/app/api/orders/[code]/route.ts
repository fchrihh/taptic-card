import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateDynamicQris } from "@/lib/qris";
import { enforceRateLimit } from "@/lib/rate-limit";
import { maskPhone } from "@/lib/security";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const limited = enforceRateLimit(request, "public-order-lookup", {
    limit: 60,
    windowMs: 5 * 60 * 1000,
    message: "Terlalu banyak permintaan cek pesanan. Coba lagi sebentar lagi.",
  });
  if (limited) return limited;

  const { code } = await context.params;
  const order = await prisma.order.findUnique({
    where: { orderCode: code.trim().toUpperCase() },
    include: {
      items: {
        select: {
          id: true,
          productName: true,
          price: true,
          quantity: true,
          subtotal: true,
        },
      },
      card: {
        select: {
          slug: true,
          customSlug: true,
          businessName: true,
          logoUrl: true,
          accentColor: true,
          whatsappNumber: true,
          qrisImageUrl: true,
          qrisPayload: true,
          bankName: true,
          bankAccountNumber: true,
          bankAccountHolder: true,
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  const dynamicQris =
    order.paymentMethod === "QRIS" && order.card.qrisPayload
      ? generateDynamicQris(order.card.qrisPayload, order.totalAmount)
      : null;

  return NextResponse.json({
    order: {
      id: order.id,
      orderCode: order.orderCode,
      orderType: order.orderType,
      customerName: order.customerName,
      customerPhone: maskPhone(order.customerPhone),
      tableNumber: order.tableNumber,
      notes: order.notes,
      paymentMethod: order.paymentMethod,
      uniqueCode: order.uniqueCode,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      serviceAmount: order.serviceAmount,
      taxAmount: order.taxAmount,
      totalAmount: order.totalAmount,
      status: order.status,
      paymentNotifiedAt: order.paymentNotifiedAt ? order.paymentNotifiedAt.toISOString() : null,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      items: order.items,
      card: {
        slug: order.card.customSlug || order.card.slug,
        businessName: order.card.businessName,
        logoUrl: order.card.logoUrl,
        accentColor: order.card.accentColor,
        whatsappNumber: order.card.whatsappNumber,
        qrisImageUrl: order.card.qrisImageUrl,
        bankName: order.card.bankName,
        bankAccountNumber: order.card.bankAccountNumber,
        bankAccountHolder: order.card.bankAccountHolder,
      },
    },
    dynamicQris,
  });
}
