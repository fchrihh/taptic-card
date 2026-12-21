import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { calcTotals } from "@/lib/pos";
import { awardLoyaltyStampIfEligible } from "@/lib/loyalty";
import {
  calcDeliveryItemPrice,
  calcPlatformFee,
  isOnlineDeliveryChannel,
  parseDeliveryConfig,
} from "@/lib/delivery";
import { generateOrderCode } from "@/lib/utils";
import { parseVariants, resolveSelectedVariants } from "@/lib/variants";

const createPosOrderSchema = z
  .object({
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          quantity: z.number().int().min(1).max(999),
          variantOptionIds: z.array(z.string()).optional().default([]),
        })
      )
      .default([]),
    customItems: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(150),
          price: z.number().int().min(0).max(100_000_000),
          quantity: z.number().int().min(1).max(999),
        })
      )
      .default([]),
    customerName: z.string().max(100).optional().default(""),
    customerPhone: z.string().max(30).optional().default(""),
    customerEmail: z.string().max(255).optional().default(""),
    tableNumber: z.string().max(30).optional().default(""),
    orderType: z.enum(["DINE_IN", "TAKEAWAY"]).default("DINE_IN"),
    channel: z.enum(["DIRECT", "GOFOOD", "GRABFOOD", "SHOPEEFOOD"]).optional().default("DIRECT"),
    externalOrderId: z.string().trim().max(60).optional().default(""),
    notes: z.string().max(300).optional().default(""),
    paymentMethod: z.enum(["CASH", "QRIS", "TRANSFER", "CARD", "OJOL"]).default("CASH"),
    discountType: z.enum(["NONE", "PERCENT", "NOMINAL"]).default("NONE"),
    discountValue: z.number().min(0).max(100_000_000).default(0),
    payNow: z.boolean().default(true),
    cashReceived: z.number().int().min(0).max(1_000_000_000).default(0),
  })
  .refine((d) => d.items.length + d.customItems.length > 0, {
    message: "Keranjang masih kosong",
  });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const access = await requirePosAccess(id);
    if (!access.ok) return access.response;
    const { card, session } = access;

    const body = await request.json().catch(() => null);
    const parsed = createPosOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pesanan tidak valid" },
        { status: 400 }
      );
    }
    const d = parsed.data;

    const products = await prisma.productItem.findMany({ where: { cardId: id } });
    const productMap = new Map(products.map((p) => [p.id, p]));

    const lines: {
      productId?: string;
      productName: string;
      price: number;
      costPrice: number;
      quantity: number;
      subtotal: number;
    }[] = [];
    const stockUsage = new Map<string, number>();

    for (const it of d.items) {
      const p = productMap.get(it.productId);
      if (!p) {
        return NextResponse.json(
          { error: "Ada menu yang sudah berubah. Klik tombol muat ulang menu lalu coba lagi." },
          { status: 400 }
        );
      }
      if (!p.isAvailable) {
        return NextResponse.json({ error: `${p.name} sedang habis` }, { status: 400 });
      }
      if (p.stock !== null) {
        const used = (stockUsage.get(p.id) || 0) + it.quantity;
        if (used > p.stock) {
          return NextResponse.json(
            { error: `Stok "${p.name}" hanya tersisa ${p.stock}` },
            { status: 400 }
          );
        }
        stockUsage.set(p.id, used);
      }

      const groups = parseVariants(p.variants);
      const resolved = resolveSelectedVariants(groups, it.variantOptionIds);
      if (!resolved.ok) {
        return NextResponse.json({ error: `${p.name}: ${resolved.error}` }, { status: 400 });
      }
      const deliveryCfg = parseDeliveryConfig(card.deliveryConfig);
      const markupPct = isOnlineDeliveryChannel(d.channel)
        ? deliveryCfg[d.channel].markupPct
        : 0;
      const baseUnitPrice = p.price + resolved.extraPrice;
      const unitPrice = markupPct > 0 ? calcDeliveryItemPrice(baseUnitPrice, markupPct) : baseUnitPrice;
      lines.push({
        productId: p.id,
        productName: `${p.name}${resolved.suffix}`.slice(0, 150),
        price: unitPrice,
        costPrice: p.costPrice || 0,
        quantity: it.quantity,
        subtotal: unitPrice * it.quantity,
      });
    }

    for (const c of d.customItems) {
      lines.push({
        productName: c.name,
        price: c.price,
        costPrice: 0,
        quantity: c.quantity,
        subtotal: c.price * c.quantity,
      });
    }

    const itemsSubtotal = lines.reduce((sum, l) => sum + l.subtotal, 0);
    if (itemsSubtotal <= 0) {
      return NextResponse.json({ error: "Total pesanan harus lebih dari Rp 0" }, { status: 400 });
    }

    const totals = calcTotals(itemsSubtotal, {
      discountType: d.discountType,
      discountValue: d.discountValue,
      servicePercent: card.serviceChargePercent,
      taxPercent: card.taxPercent,
    });

    let cashReceived = 0;
    let changeAmount = 0;
    if (d.payNow && d.paymentMethod === "CASH") {
      cashReceived = d.cashReceived > 0 ? d.cashReceived : totals.total;
      if (cashReceived < totals.total) {
        return NextResponse.json(
          { error: "Uang yang diterima kurang dari total tagihan" },
          { status: 400 }
        );
      }
      changeAmount = cashReceived - totals.total;
    }

    let orderCode = generateOrderCode();
    while (await prisma.order.findUnique({ where: { orderCode } })) {
      orderCode = generateOrderCode();
    }

    const order = await prisma.$transaction(async (tx) => {
      for (const [productId, qty] of stockUsage.entries()) {
        const prod = productMap.get(productId);
        if (!prod || prod.stock === null) continue;
        const dec = await tx.productItem.updateMany({
          where: { id: productId, stock: { gte: qty } },
          data: { stock: { decrement: qty } },
        });
        if (dec.count === 0) {
          throw new Error(`Stok "${prod.name}" tidak mencukupi`);
        }
        await tx.productItem.updateMany({
          where: { id: productId, stock: { lte: 0 } },
          data: { isAvailable: false },
        });
      }

      const deliveryCfg = parseDeliveryConfig(card.deliveryConfig);
      const isOjol = isOnlineDeliveryChannel(d.channel);
      const platformFee = isOnlineDeliveryChannel(d.channel)
        ? calcPlatformFee(totals.subtotal, deliveryCfg[d.channel].commissionPct)
        : 0;
      const effectivePaymentMethod = isOjol ? "OJOL" : d.paymentMethod;
      const effectiveOrderType = isOjol ? "TAKEAWAY" : d.orderType;

      return tx.order.create({
        data: {
          orderCode,
          cardId: id,
          source: isOjol ? "DELIVERY" : "POS",
          channel: d.channel,
          externalOrderId: d.externalOrderId.trim(),
          orderType: effectiveOrderType,
          customerName: d.customerName.trim() || (isOjol ? `Driver ${d.channel}` : "Pelanggan"),
          customerPhone: d.customerPhone.trim(),
          customerEmail: d.customerEmail.trim().toLowerCase(),
          tableNumber: isOjol ? "" : d.tableNumber.trim(),
          notes: d.notes.trim(),
          cashierName: session.name,
          paymentMethod: effectivePaymentMethod,
          uniqueCode: 0,
          subtotal: totals.subtotal,
          discountAmount: totals.discount,
          serviceAmount: totals.service,
          taxAmount: totals.tax,
          platformFee,
          totalAmount: totals.total,
          cashReceived: isOjol ? 0 : cashReceived,
          changeAmount: isOjol ? 0 : changeAmount,
          status: d.payNow || isOjol ? "CONFIRMED" : "PENDING_PAYMENT",
          paidAt: d.payNow || isOjol ? new Date() : null,
          items: { create: lines },
        },
        include: { items: true },
      });
    });

    if (d.payNow && order.customerPhone) {
      awardLoyaltyStampIfEligible({
        cardId: id,
        phone: order.customerPhone,
        name: order.customerName,
        orderTotal: order.totalAmount,
      }).catch(() => {});
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("POS create order error:", error);
    return NextResponse.json({ error: "Gagal membuat pesanan kasir" }, { status: 500 });
  }
}
