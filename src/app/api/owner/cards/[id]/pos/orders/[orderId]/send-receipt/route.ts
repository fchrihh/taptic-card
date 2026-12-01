import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { isValidEmail, sendReceiptEmail } from "@/lib/email";

const bodySchema = z.object({
  email: z.string().trim().min(3, "Alamat email wajib diisi").max(255),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; orderId: string }> }
) {
  try {
    const { id, orderId } = await context.params;
    const access = await requirePosAccess(id);
    if (!access.ok) return access.response;
    const { card, session } = access;

    const raw = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success || !isValidEmail(parsed.data.email)) {
      return NextResponse.json(
        { error: "Masukkan alamat email yang valid (contoh: nama@gmail.com)" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();

    const order = await prisma.order.findFirst({
      where: { id: orderId, cardId: id },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    }

    const result = await sendReceiptEmail(email, {
      orderCode: order.orderCode,
      businessName: card.businessName,
      subdomain: card.subdomain || card.customSlug || "",
      replyTo: session.email,
      address: card.address,
      whatsappNumber: card.whatsappNumber,
      logoUrl: card.logoUrl,
      receiptFooter: card.receiptFooter,
      hideBranding: card.hideBranding,
      customerName: order.customerName,
      orderType: order.orderType,
      tableNumber: order.tableNumber,
      notes: order.notes,
      cashierName: order.cashierName,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      serviceAmount: order.serviceAmount,
      taxAmount: order.taxAmount,
      uniqueCode: order.uniqueCode,
      totalAmount: order.totalAmount,
      cashReceived: order.cashReceived,
      changeAmount: order.changeAmount,
      createdAt: order.createdAt,
      items: order.items.map((it) => ({
        productName: it.productName,
        price: it.price,
        quantity: it.quantity,
        subtotal: it.subtotal,
      })),
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Gagal mengirim struk ke email" },
        { status: 500 }
      );
    }

    if (order.customerEmail !== email) {
      await prisma.order.update({
        where: { id: order.id },
        data: { customerEmail: email },
      });
    }

    return NextResponse.json({
      ok: true,
      email,
      provider: result.provider,
    });
  } catch (error) {
    console.error("Send receipt email error:", error);
    return NextResponse.json({ error: "Gagal mengirim struk email" }, { status: 500 });
  }
}
