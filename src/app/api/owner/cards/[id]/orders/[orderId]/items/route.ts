import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { calcTotals } from "@/lib/pos";

const addItemsSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; orderId: string }> }
) {
  const { id, orderId } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const parsed = addItemsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Item tambahan tidak valid" },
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
  if (existing.status !== "PENDING_PAYMENT" || existing.paidAt !== null) {
    return NextResponse.json(
      { error: "Hanya Open Bill (belum dibayar) yang dapat ditambah item." },
      { status: 400 }
    );
  }

  const card = await prisma.card.findUnique({
    where: { id },
    select: {
      taxPercent: true,
      serviceChargePercent: true,
      products: true,
    },
  });
  if (!card) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  const productMap = new Map(card.products.map((p) => [p.id, p]));
  const newLines: {
    productId: string;
    productName: string;
    price: number;
    costPrice: number;
    quantity: number;
    subtotal: number;
  }[] = [];
  const stockUsage = new Map<string, number>();

  for (const item of parsed.data.items) {
    const prod = productMap.get(item.productId);
    if (!prod || !prod.isAvailable) continue;
    const prevQty = stockUsage.get(prod.id) || 0;
    const nextQty = prevQty + item.quantity;
    if (prod.stock !== null && prod.stock < nextQty) {
      return NextResponse.json(
        { error: `Stok "${prod.name}" hanya tersisa ${prod.stock}` },
        { status: 400 }
      );
    }
    stockUsage.set(prod.id, nextQty);
    newLines.push({
      productId: prod.id,
      productName: prod.name,
      price: prod.price,
      costPrice: prod.costPrice || 0,
      quantity: item.quantity,
      subtotal: prod.price * item.quantity,
    });
  }

  if (newLines.length === 0) {
    return NextResponse.json({ error: "Menu tidak ditemukan" }, { status: 400 });
  }

  const addedSubtotal = newLines.reduce((s, l) => s + l.subtotal, 0);
  const existingSubtotal = existing.items.reduce((s, i) => s + i.subtotal, 0);
  const nextSubtotal = existingSubtotal + addedSubtotal;

  const totals = calcTotals(nextSubtotal, {
    discountType: existing.discountAmount > 0 ? "NOMINAL" : "NONE",
    discountValue: existing.discountAmount,
    servicePercent: card.serviceChargePercent,
    taxPercent: card.taxPercent,
  });

  const updated = await prisma.$transaction(async (tx) => {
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

    await tx.orderItem.createMany({
      data: newLines.map((l) => ({
        orderId,
        ...l,
      })),
    });

    return tx.order.update({
      where: { id: orderId },
      data: {
        subtotal: totals.subtotal,
        discountAmount: totals.discount,
        serviceAmount: totals.service,
        taxAmount: totals.tax,
        totalAmount: totals.total + existing.uniqueCode,
      },
      include: { items: true },
    });
  });

  return NextResponse.json({ order: updated });
}
