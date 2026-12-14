import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isCardBusiness } from "@/lib/plans";
import { calcTotals, type DiscountType } from "@/lib/pos";
import { generateOrderCode } from "@/lib/utils";
import { isEmailConfigured, isValidEmail, sendReceiptEmail } from "@/lib/email";
import { parseVariants, resolveSelectedVariants } from "@/lib/variants";
import { enforceRateLimit } from "@/lib/rate-limit";
import crypto from "crypto";

const createOrderSchema = z.object({
  customerName: z.string().min(2, "Nama pemesan wajib diisi").max(100),
  customerPhone: z.string().max(30).optional().default(""),
  customerEmail: z.string().max(255).optional().default(""),
  orderType: z.enum(["DINE_IN", "TAKEAWAY"]).optional(),
  tableNumber: z.string().max(30).optional().default(""),
  notes: z.string().max(300).optional().default(""),
  promoCode: z.string().max(50).optional().default(""),
  paymentMethod: z.enum(["QRIS", "CASH"]).default("QRIS"),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        variantOptionIds: z.array(z.string()).optional().default([]),
      })
    )
    .min(1, "Keranjang pesanan masih kosong"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const limited = enforceRateLimit(request, "public-order", {
    limit: 20,
    windowMs: 10 * 60 * 1000,
    message: "Terlalu banyak pesanan dalam waktu singkat. Mohon tunggu sebentar.",
  });
  if (limited) return limited;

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
        owner: { select: { email: true } },
      },
    });

    if (!card || card.status !== "ACTIVE") {
      return NextResponse.json({ error: "Toko tidak ditemukan" }, { status: 404 });
    }

    if (!isCardBusiness(card) || !card.enableOrdering) {
      return NextResponse.json(
        { error: "Fitur pemesanan online hanya aktif untuk paket BUSINESS" },
        { status: 403 }
      );
    }

    const productMap = new Map(card.products.map((p) => [p.id, p]));
    const orderItems: {
      productId: string;
      productName: string;
      price: number;
      costPrice: number;
      quantity: number;
      subtotal: number;
    }[] = [];

    let itemsSubtotal = 0;
    const stockUsage = new Map<string, number>();

    for (const reqItem of parsed.data.items) {
      const prod = productMap.get(reqItem.productId);
      if (!prod || !prod.isAvailable) {
        return NextResponse.json(
          { error: "Salah satu produk tidak tersedia atau sudah habis" },
          { status: 400 }
        );
      }

      if (prod.stock !== null) {
        const used = (stockUsage.get(prod.id) || 0) + reqItem.quantity;
        if (used > prod.stock) {
          return NextResponse.json(
            { error: `Stok "${prod.name}" tersisa ${prod.stock} item` },
            { status: 400 }
          );
        }
        stockUsage.set(prod.id, used);
      }

      const groups = parseVariants(prod.variants);
      const resolved = resolveSelectedVariants(groups, reqItem.variantOptionIds);
      if (!resolved.ok) {
        return NextResponse.json({ error: `${prod.name}: ${resolved.error}` }, { status: 400 });
      }

      const unitPrice = prod.price + resolved.extraPrice;
      const subtotal = unitPrice * reqItem.quantity;
      itemsSubtotal += subtotal;
      orderItems.push({
        productId: prod.id,
        productName: `${prod.name}${resolved.suffix}`.slice(0, 150),
        price: unitPrice,
        costPrice: prod.costPrice || 0,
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

    // Apply promo voucher if valid
    let appliedPromoCode = "";
    let discountType: DiscountType = "NONE";
    let discountValue = 0;
    const reqPromo = parsed.data.promoCode.trim().toUpperCase();
    if (reqPromo) {
      const validPromoCode = card.promoCode.trim().toUpperCase();
      if (
        !card.showPromo ||
        !validPromoCode ||
        reqPromo !== validPromoCode ||
        card.promoDiscountType === "NONE" ||
        card.promoDiscountValue <= 0
      ) {
        return NextResponse.json(
          { error: `Kode voucher "${reqPromo}" tidak valid atau sedang tidak aktif` },
          { status: 400 }
        );
      }
      if (card.promoMinOrder > 0 && itemsSubtotal < card.promoMinOrder) {
        return NextResponse.json(
          {
            error: `Voucher "${reqPromo}" minimal belanja Rp ${card.promoMinOrder.toLocaleString("id-ID")}`,
          },
          { status: 400 }
        );
      }
      appliedPromoCode = validPromoCode;
      discountType = card.promoDiscountType === "PERCENT" ? "PERCENT" : "NOMINAL";
      discountValue = card.promoDiscountValue;
    }

    // Tax / service charge / discount configured by the owner are applied to online orders too
    const totals = calcTotals(itemsSubtotal, {
      discountType,
      discountValue,
      servicePercent: card.serviceChargePercent,
      taxPercent: card.taxPercent,
    });
    let totalAmount = totals.total;

    let orderCode = generateOrderCode();
    while (await prisma.order.findUnique({ where: { orderCode } })) {
      orderCode = generateOrderCode();
    }

    // Generate collision-free unique code (+Rp 1..99) for QRIS orders (only when total > 0)
    let uniqueCode = 0;
    if (parsed.data.paymentMethod === "QRIS" && card.enableUniqueCode && totals.total > 0) {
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

    const rawTable = card.enableTableNumber ? parsed.data.tableNumber.trim() : "";
    const orderType = parsed.data.orderType || (rawTable ? "DINE_IN" : "TAKEAWAY");
    const tableNumber = orderType === "DINE_IN" ? rawTable : "";
    const customerEmail = parsed.data.customerEmail.trim().toLowerCase();

    let order;
    try {
      order = await prisma.$transaction(async (tx) => {
        for (const [productId, qty] of stockUsage.entries()) {
          const prod = productMap.get(productId);
          if (!prod || prod.stock === null) continue;
          const dec = await tx.productItem.updateMany({
            where: { id: productId, stock: { gte: qty } },
            data: { stock: { decrement: qty } },
          });
          if (dec.count === 0) {
            throw new Error(`STOK_HABIS:${prod.name}`);
          }
          await tx.productItem.updateMany({
            where: { id: productId, stock: { lte: 0 } },
            data: { isAvailable: false },
          });
        }

        return tx.order.create({
          data: {
            orderCode,
            cardId: card.id,
            source: "ONLINE",
            orderType,
            customerName: parsed.data.customerName.trim(),
            customerPhone: parsed.data.customerPhone.trim(),
            customerEmail: isValidEmail(customerEmail) ? customerEmail : "",
            tableNumber,
            notes: parsed.data.notes.trim(),
            promoCode: appliedPromoCode,
            paymentMethod: parsed.data.paymentMethod,
            uniqueCode,
            subtotal: totals.subtotal,
            discountAmount: totals.discount,
            serviceAmount: totals.service,
            taxAmount: totals.tax,
            totalAmount,
            status: "PENDING_PAYMENT",
            items: {
              create: orderItems,
            },
          },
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
          },
        });
      });
    } catch (txErr) {
      if (txErr instanceof Error && txErr.message.startsWith("STOK_HABIS:")) {
        const prodName = txErr.message.slice("STOK_HABIS:".length);
        return NextResponse.json(
          { error: `Maaf, stok "${prodName}" baru saja habis atau tidak mencukupi.` },
          { status: 409 }
        );
      }
      throw txErr;
    }

    // Automatically email digital receipt ONLY when the customer explicitly provides a valid email
    if (isValidEmail(customerEmail) && isEmailConfigured()) {
      sendReceiptEmail(customerEmail, {
        orderCode: order.orderCode,
        businessName: card.businessName,
        subdomain: card.subdomain || card.customSlug || "",
        replyTo: card.owner?.email || "",
        address: card.address,
        whatsappNumber: card.whatsappNumber,
        logoUrl: card.logoUrl,
        receiptFooter: card.receiptFooter,
        hideBranding: card.hideBranding,
        customerName: order.customerName,
        orderType: order.orderType,
        tableNumber: order.tableNumber,
        notes: order.notes,
        cashierName: "",
        paymentMethod: order.paymentMethod,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        serviceAmount: order.serviceAmount,
        taxAmount: order.taxAmount,
        uniqueCode: order.uniqueCode,
        totalAmount: order.totalAmount,
        cashReceived: 0,
        changeAmount: 0,
        createdAt: order.createdAt,
        items: order.items.map((it) => ({
          productName: it.productName,
          price: it.price,
          quantity: it.quantity,
          subtotal: it.subtotal,
        })),
      }).catch((err) => {
        console.error("Auto customer email receipt error:", err);
      });
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json({ error: "Gagal membuat pesanan" }, { status: 500 });
  }
}
