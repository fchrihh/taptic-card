import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isCardBusiness } from "@/lib/plans";
import { enforceRateLimit } from "@/lib/rate-limit";
import { generateOrderCode } from "@/lib/utils";
import { calcPlatformFee, parseDeliveryConfig } from "@/lib/delivery";

const webhookOrderSchema = z.object({
  channel: z.enum(["GOFOOD", "GRABFOOD", "SHOPEEFOOD"]),
  externalOrderId: z.string().trim().min(1, "externalOrderId wajib diisi").max(60),
  customerName: z.string().trim().max(100).optional().default(""),
  notes: z.string().trim().max(300).optional().default(""),
  platformFee: z.number().int().min(0).max(100_000_000).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().optional(),
        name: z.string().trim().min(1).max(150),
        quantity: z.number().int().min(1).max(999),
        price: z.number().int().min(0).max(100_000_000),
      })
    )
    .min(1, "Minimal 1 item pesanan")
    .max(50),
});

/**
 * Layer 3 Delivery Webhook Bridge:
 * Allows Official Aggregators (Deliverect/UrbanPiper), Partner APIs, or automation bridges
 * (n8n/Make/Android Forwarder) to push GoFood/GrabFood/ShopeeFood orders straight into
 * TapTic POS & Kitchen Display System (KDS).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  const limited = enforceRateLimit(request, "delivery-webhook", {
    limit: 60,
    windowMs: 60 * 1000,
    message: "Terlalu banyak request webhook delivery.",
  });
  if (limited) return limited;

  const { cardId } = await context.params;
  const incomingSecret = (request.headers.get("x-taptic-secret") || "").trim();
  if (!incomingSecret) {
    return NextResponse.json({ error: "Header x-taptic-secret wajib diisi" }, { status: 401 });
  }

  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: { products: true },
  });

  if (!card || !isCardBusiness(card)) {
    return NextResponse.json({ error: "Outlet tidak ditemukan atau bukan paket BUSINESS" }, { status: 404 });
  }

  const expectedSecret = card.deliveryWebhookSecret.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "Webhook Delivery belum diaktifkan di Pengaturan POS" },
      { status: 403 }
    );
  }

  const inBuf = Buffer.from(incomingSecret);
  const expBuf = Buffer.from(expectedSecret);
  const validSecret = inBuf.length === expBuf.length && crypto.timingSafeEqual(inBuf, expBuf);
  if (!validSecret) {
    return NextResponse.json({ error: "Secret webhook tidak valid" }, { status: 403 });
  }

  const parsed = webhookOrderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Payload webhook tidak valid" },
      { status: 400 }
    );
  }
  const d = parsed.data;

  // Idempotency guard: if externalOrderId already exists for this card, return existing order
  const existing = await prisma.order.findFirst({
    where: { cardId: card.id, externalOrderId: d.externalOrderId },
    include: { items: true },
  });
  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true, order: existing });
  }

  const byId = new Map(card.products.map((p) => [p.id, p]));
  const byName = new Map(card.products.map((p) => [p.name.trim().toLowerCase(), p]));
  const stockUsage = new Map<string, number>();

  const lines = d.items.map((it) => {
    const matched =
      (it.productId ? byId.get(it.productId) : undefined) ||
      byName.get(it.name.trim().toLowerCase());
    if (matched && matched.stock !== null) {
      stockUsage.set(matched.id, (stockUsage.get(matched.id) || 0) + it.quantity);
    }
    return {
      productId: matched?.id,
      productName: it.name.slice(0, 150),
      price: it.price,
      costPrice: matched?.costPrice || 0,
      quantity: it.quantity,
      subtotal: it.price * it.quantity,
    };
  });

  const subtotal = lines.reduce((s, l) => s + l.subtotal, 0);
  const deliveryCfg = parseDeliveryConfig(card.deliveryConfig);
  const platformFee =
    d.platformFee !== undefined
      ? d.platformFee
      : calcPlatformFee(subtotal, deliveryCfg[d.channel].commissionPct);

  let orderCode = generateOrderCode();
  while (await prisma.order.findUnique({ where: { orderCode } })) {
    orderCode = generateOrderCode();
  }

  const order = await prisma.$transaction(async (tx) => {
    // Best-effort atomic stock decrement (never reject an already-accepted Ojol order)
    for (const [productId, qty] of stockUsage.entries()) {
      await tx.productItem.updateMany({
        where: { id: productId, stock: { gte: qty } },
        data: { stock: { decrement: qty } },
      });
      await tx.productItem.updateMany({
        where: { id: productId, stock: { lte: 0 } },
        data: { isAvailable: false },
      });
    }

    return tx.order.create({
      data: {
        orderCode,
        cardId: card.id,
        source: "DELIVERY",
        channel: d.channel,
        externalOrderId: d.externalOrderId,
        orderType: "TAKEAWAY",
        customerName: d.customerName || `Driver ${d.channel}`,
        notes: d.notes,
        cashierName: `Auto ${d.channel}`,
        paymentMethod: "OJOL",
        uniqueCode: 0,
        subtotal,
        discountAmount: 0,
        serviceAmount: 0,
        taxAmount: 0,
        platformFee,
        totalAmount: subtotal,
        cashReceived: 0,
        changeAmount: 0,
        status: "CONFIRMED",
        paidAt: new Date(),
        items: { create: lines },
      },
      include: { items: true },
    });
  });

  return NextResponse.json({ ok: true, order }, { status: 201 });
}
