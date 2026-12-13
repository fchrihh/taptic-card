import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isCardBusiness } from "@/lib/plans";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getAppBaseUrl } from "@/lib/utils";
import {
  SUBSCRIPTION_SKUS,
  createSnapTransaction,
  getMidtransConfig,
} from "@/lib/midtrans";

const checkoutSchema = z.object({
  targetPlan: z.enum(["PRO", "BUSINESS"]),
  billingCycle: z.enum(["MONTHLY", "YEARLY"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, "sub-checkout", {
    limit: 12,
    windowMs: 10 * 60 * 1000,
    message: "Terlalu banyak permintaan pembayaran. Coba lagi beberapa menit lagi.",
  });
  if (limited) return limited;

  const cfg = getMidtransConfig();
  if (!cfg.configured) {
    return NextResponse.json(
      { error: "Pembayaran otomatis Midtrans belum dikonfigurasi di server." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const card = await prisma.card.findUnique({
    where: { id },
    include: {
      owner: { select: { name: true, email: true, phone: true } },
    },
  });

  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Pilihan paket tidak valid" },
      { status: 400 }
    );
  }

  if (parsed.data.targetPlan === "PRO" && isCardBusiness(card)) {
    return NextResponse.json(
      {
        error:
          "Kartu Anda sedang aktif di paket BUSINESS. Pilih perpanjangan BUSINESS atau tunggu masa aktif berakhir.",
      },
      { status: 400 }
    );
  }

  const skuKey = `${parsed.data.targetPlan}_${parsed.data.billingCycle}` as const;
  const sku = SUBSCRIPTION_SKUS[skuKey];

  const orderId = `SUB-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const finishUrl = `${getAppBaseUrl()}/dashboard?sub_order=${encodeURIComponent(orderId)}`;

  try {
    const snap = await createSnapTransaction({
      orderId,
      amount: sku.amount,
      itemName: `${sku.label} - ${card.businessName || card.slug}`,
      customerName: card.owner?.name || session.name || "Owner TapTic",
      customerEmail: card.owner?.email || session.email || "",
      customerPhone: card.owner?.phone || undefined,
      finishUrl,
    });

    const payment = await prisma.subscriptionPayment.create({
      data: {
        orderId,
        cardId: card.id,
        userId: session.userId,
        targetPlan: sku.targetPlan,
        billingCycle: sku.billingCycle,
        durationDays: sku.durationDays,
        amount: sku.amount,
        status: "PENDING",
        snapToken: snap.token,
        snapRedirectUrl: snap.redirectUrl,
      },
    });

    return NextResponse.json({
      payment: {
        id: payment.id,
        orderId: payment.orderId,
        targetPlan: payment.targetPlan,
        billingCycle: payment.billingCycle,
        amount: payment.amount,
        status: payment.status,
        snapToken: payment.snapToken,
        snapRedirectUrl: payment.snapRedirectUrl,
      },
      clientKey: cfg.clientKey,
      isProduction: cfg.isProduction,
    });
  } catch (err) {
    console.error("Midtrans checkout error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal membuat transaksi pembayaran Midtrans",
      },
      { status: 502 }
    );
  }
}
