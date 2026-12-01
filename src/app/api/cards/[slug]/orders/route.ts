import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isCardPro } from "@/lib/plans";
import { calcTotals } from "@/lib/pos";
import { generateOrderCode } from "@/lib/utils";
import crypto from "crypto";

const createOrderSchema = z.object({
  customerName: z.string().min(2, "Nama pemesan wajib diisi").max(100),
  customerPhone: z.string().max(30).optional().default(""),
  tableNumber: z.string().max(30).optional().default(""),
  notes: z.string().max(300).optional().default(""),
  paymentMethod: z.enum(["QRIS", "CASH"]).default("QRIS"),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Keranjang pesanan masih kosong"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pesanan tidak valid" },
        { status: 400 }
      );
    }

    const card = await prisma.card.findFirst({
      where: {
        OR: [{ slug }, { customSlug: slug }, { subdomain: slug }],
      },
      include: {
        products: true,
      },
    });

    if (!card || card.status !== "ACTIVE") {
      return NextResponse.json({ error: "Toko tidak ditemukan" }, { status: 404 });
    }

    if (!isCardPro(card) || !card.enableOrdering) {
      return NextResponse.json(
        { error: "Fitur pemesanan online tidak aktif untuk toko ini" },
        { status: 403 }
      );
    }

    const productMap = new Map(card.products.map((p) => [p.id, p]));
    const orderItems: {
      productName: string;
      price: number;
      quantity: number;
      subtotal: number;
    }[] = [];

    let itemsSubtotal = 0;
    for (const reqItem of parsed.data.items) {
      const prod = productMap.get(reqItem.productId);
      if (!prod || !prod.isAvailable) {
        return NextResponse.json(
          { error: "Salah satu produk tidak tersedia atau sudah habis" },
          { status: 400 }
        );
      }
      const subtotal = prod.price * reqItem.quantity;
      itemsSubtotal += subtotal;
      orderItems.push({
        productName: prod.name,
        price: prod.price,
        quantity: reqItem.quantity,
        subtotal,
      });
    }

    if (itemsSubtotal <= 0) {
      return NextResponse.json(
        { error: "Total pesanan harus lebih dari Rp 0" },
        { status: 400 }
      );
    }

    // Tax / service charge configured by the owner are applied to online orders too
    const totals = calcTotals(itemsSubtotal, {
      servicePercent: card.serviceChargePercent,
      taxPercent: card.taxPercent,
    });
    let totalAmount = totals.total;

    let orderCode = generateOrderCode();
    while (await prisma.order.findUnique({ where: { orderCode } })) {
      orderCode = generateOrderCode();
    }

    // Generate collision-free unique code (+Rp 1..99) for QRIS orders
    let uniqueCode = 0;
    if (parsed.data.paymentMethod === "QRIS" && card.enableUniqueCode) {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const recentPending = await prisma.order.findMany({
        where: {
          cardId: card.id,
          status: "PENDING_PAYMENT",
          createdAt: { gte: twoHoursAgo },
        },
        select: { totalAmount: true },
      });
      const usedTotals = new Set(recentPending.map((o) => o.totalAmount));

      for (let attempt = 0; attempt < 30; attempt++) {
        const candidate = crypto.randomInt(1, 100);
        if (!usedTotals.has(totals.total + candidate)) {
          uniqueCode = candidate;
          break;
        }
      }
      if (uniqueCode === 0) {
        uniqueCode = crypto.randomInt(1, 100);
      }
      totalAmount += uniqueCode;
    }

    const tableNumber = card.enableTableNumber ? parsed.data.tableNumber.trim() : "";

    const order = await prisma.order.create({
      data: {
        orderCode,
        cardId: card.id,
        source: "ONLINE",
        orderType: tableNumber ? "DINE_IN" : "TAKEAWAY",
        customerName: parsed.data.customerName.trim(),
        customerPhone: parsed.data.customerPhone.trim(),
        tableNumber,
        notes: parsed.data.notes.trim(),
        paymentMethod: parsed.data.paymentMethod,
        uniqueCode,
        subtotal: totals.subtotal,
        serviceAmount: totals.service,
        taxAmount: totals.tax,
        totalAmount,
        status: "PENDING_PAYMENT",
        items: {
          create: orderItems,
        },
      },
      include: {
        items: true,
      },
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json({ error: "Gagal membuat pesanan" }, { status: 500 });
  }
}
