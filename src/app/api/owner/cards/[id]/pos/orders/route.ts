import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { calcTotals } from "@/lib/pos";
import { generateOrderCode } from "@/lib/utils";

const createPosOrderSchema = z
  .object({
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          quantity: z.number().int().min(1).max(999),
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
    notes: z.string().max(300).optional().default(""),
    paymentMethod: z.enum(["CASH", "QRIS", "TRANSFER", "CARD"]).default("CASH"),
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

    const lines: { productName: string; price: number; quantity: number; subtotal: number }[] = [];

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
      lines.push({
        productName: p.name,
        price: p.price,
        quantity: it.quantity,
        subtotal: p.price * it.quantity,
      });
    }

    for (const c of d.customItems) {
      lines.push({
        productName: c.name,
        price: c.price,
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

    const order = await prisma.order.create({
      data: {
        orderCode,
        cardId: id,
        source: "POS",
        orderType: d.orderType,
        customerName: d.customerName.trim() || "Pelanggan",
        customerPhone: d.customerPhone.trim(),
        customerEmail: d.customerEmail.trim().toLowerCase(),
        tableNumber: d.tableNumber.trim(),
        notes: d.notes.trim(),
        cashierName: session.name,
        paymentMethod: d.paymentMethod,
        uniqueCode: 0,
        subtotal: totals.subtotal,
        discountAmount: totals.discount,
        serviceAmount: totals.service,
        taxAmount: totals.tax,
        totalAmount: totals.total,
        cashReceived,
        changeAmount,
        status: d.payNow ? "CONFIRMED" : "PENDING_PAYMENT",
        paidAt: d.payNow ? new Date() : null,
        items: { create: lines },
      },
      include: { items: true },
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("POS create order error:", error);
    return NextResponse.json({ error: "Gagal membuat pesanan kasir" }, { status: 500 });
  }
}
