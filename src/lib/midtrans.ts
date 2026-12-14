import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { isEmailConfigured, sendSubscriptionInvoiceEmail } from "@/lib/email";

export type SubTargetPlan = "PRO" | "BUSINESS";
export type SubBillingCycle = "MONTHLY" | "YEARLY";

export interface SubscriptionSku {
  targetPlan: SubTargetPlan;
  billingCycle: SubBillingCycle;
  durationDays: number;
  amount: number;
  label: string;
}

export const SUBSCRIPTION_SKUS: Record<`${SubTargetPlan}_${SubBillingCycle}`, SubscriptionSku> = {
  PRO_MONTHLY: {
    targetPlan: "PRO",
    billingCycle: "MONTHLY",
    durationDays: 30,
    amount: 49_000,
    label: "TapTic PRO (1 Bulan / 30 Hari)",
  },
  PRO_YEARLY: {
    targetPlan: "PRO",
    billingCycle: "YEARLY",
    durationDays: 365,
    amount: 499_000,
    label: "TapTic PRO (1 Tahun / 365 Hari)",
  },
  BUSINESS_MONTHLY: {
    targetPlan: "BUSINESS",
    billingCycle: "MONTHLY",
    durationDays: 30,
    amount: 99_000,
    label: "TapTic BUSINESS (1 Bulan / 30 Hari)",
  },
  BUSINESS_YEARLY: {
    targetPlan: "BUSINESS",
    billingCycle: "YEARLY",
    durationDays: 365,
    amount: 999_000,
    label: "TapTic BUSINESS (1 Tahun / 365 Hari)",
  },
};

export function getMidtransConfig() {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY || "").trim();
  const clientKey = (process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "").trim();
  const isProduction = (process.env.MIDTRANS_IS_PRODUCTION || "false").trim().toLowerCase() === "true";

  const snapBaseUrl = isProduction
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const coreBaseUrl = isProduction
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2";

  return {
    serverKey,
    clientKey,
    isProduction,
    snapBaseUrl,
    coreBaseUrl,
    configured: Boolean(serverKey && clientKey),
  };
}

export function isMidtransConfigured(): boolean {
  return getMidtransConfig().configured;
}

export function verifyMidtransSignature(opts: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const { serverKey } = getMidtransConfig();
  if (!serverKey || !opts.signatureKey) return false;
  const payload = `${opts.orderId}${opts.statusCode}${opts.grossAmount}${serverKey}`;
  const expected = crypto.createHash("sha512").update(payload).digest("hex");
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "utf8"),
      Buffer.from(opts.signatureKey.trim().toLowerCase(), "utf8")
    );
  } catch {
    return false;
  }
}

export async function createSnapTransaction(opts: {
  orderId: string;
  amount: number;
  itemName: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  finishUrl?: string;
}): Promise<{ token: string; redirectUrl: string }> {
  const cfg = getMidtransConfig();
  if (!cfg.configured) {
    throw new Error("Midtrans belum dikonfigurasi di server");
  }

  const authHeader = "Basic " + Buffer.from(`${cfg.serverKey}:`).toString("base64");
  const body = {
    transaction_details: {
      order_id: opts.orderId,
      gross_amount: opts.amount,
    },
    item_details: [
      {
        id: opts.orderId.slice(0, 40),
        price: opts.amount,
        quantity: 1,
        name: opts.itemName.slice(0, 50),
      },
    ],
    customer_details: {
      first_name: (opts.customerName || "Owner TapTic").slice(0, 50),
      email: opts.customerEmail || undefined,
      phone: opts.customerPhone || undefined,
    },
    ...(opts.finishUrl
      ? {
          callbacks: {
            finish: opts.finishUrl,
          },
        }
      : {}),
  };

  const res = await fetch(cfg.snapBaseUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: authHeader,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    const msg =
      (Array.isArray(data.error_messages) && data.error_messages.join(", ")) ||
      data.status_message ||
      "Gagal membuat transaksi Midtrans";
    throw new Error(msg);
  }

  return {
    token: String(data.token),
    redirectUrl: String(data.redirect_url || ""),
  };
}

export async function fetchMidtransTransactionStatus(orderId: string): Promise<{
  transactionStatus: string;
  fraudStatus: string;
  paymentType: string;
  grossAmount: number;
} | null> {
  const cfg = getMidtransConfig();
  if (!cfg.serverKey) return null;

  const authHeader = "Basic " + Buffer.from(`${cfg.serverKey}:`).toString("base64");
  try {
    const res = await fetch(`${cfg.coreBaseUrl}/${encodeURIComponent(orderId)}/status`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: authHeader,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || !data.transaction_status) return null;
    return {
      transactionStatus: String(data.transaction_status),
      fraudStatus: String(data.fraud_status || ""),
      paymentType: String(data.payment_type || ""),
      grossAmount: Math.round(Number(data.gross_amount || 0)),
    };
  } catch {
    return null;
  }
}

export function isMidtransPaidStatus(transactionStatus: string, fraudStatus = ""): boolean {
  if (transactionStatus === "settlement") return true;
  if (transactionStatus === "capture" && fraudStatus !== "challenge" && fraudStatus !== "deny") {
    return true;
  }
  return false;
}

/**
 * Idempotently marks a SubscriptionPayment as PAID and upgrades/extends the Card's plan.
 * Safe to call from both Midtrans Webhook and client-side status sync.
 */
export async function activateSubscriptionFromPayment(
  orderId: string,
  paymentType = ""
): Promise<{
  activated: boolean;
  plan?: string;
  planExpiresAt?: Date | null;
}> {
  return prisma.$transaction(async (tx) => {
    // Atomic claim: prevents double-extending planExpiresAt when webhook & client sync race
    const claimed = await tx.subscriptionPayment.updateMany({
      where: { orderId, status: { not: "PAID" } },
      data: {
        status: "PAID",
        ...(paymentType ? { paymentType } : {}),
        paidAt: new Date(),
      },
    });

    const payment = await tx.subscriptionPayment.findUnique({
      where: { orderId },
      include: {
        card: {
          select: {
            id: true,
            businessName: true,
            plan: true,
            planExpiresAt: true,
            owner: { select: { name: true, email: true } },
          },
        },
      },
    });

    if (!payment || !payment.card) {
      return { activated: false };
    }

    // Already claimed by a concurrent call — idempotent no-op!
    if (claimed.count === 0) {
      return {
        activated: true,
        plan: payment.card.plan,
        planExpiresAt: payment.card.planExpiresAt,
      };
    }

    const nowMs = Date.now();
    const DAY_MS = 24 * 60 * 60 * 1000;
    const currentExpiresMs = payment.card.planExpiresAt?.getTime() ?? 0;
    const hasActiveExpiry = currentExpiresMs > nowMs;

    // Never downgrade an active BUSINESS card to PRO (e.g. if an older pending PRO invoice settles late)
    const isActiveBusiness =
      payment.card.plan === "BUSINESS" && (payment.card.planExpiresAt === null || hasActiveExpiry);
    if (isActiveBusiness && payment.targetPlan === "PRO") {
      // Convert paid PRO days proportionally into extra BUSINESS days
      const bonusBizDays = Math.max(1, Math.floor(payment.durationDays * (49_000 / 99_000)));
      const nextExpiresAt =
        payment.card.planExpiresAt === null
          ? null
          : new Date(currentExpiresMs + bonusBizDays * DAY_MS);
      const updatedCard = await tx.card.update({
        where: { id: payment.cardId },
        data: {
          planExpiresAt: nextExpiresAt,
          proReminderSentAt: null,
        },
        select: { plan: true, planExpiresAt: true },
      });
      return {
        activated: true,
        plan: updatedCard.plan,
        planExpiresAt: updatedCard.planExpiresAt,
      };
    }

    // Same plan renewal stacks remaining days; PRO -> BUSINESS upgrade credits prorated remaining PRO days
    let baseMs = nowMs;
    if (payment.card.plan === payment.targetPlan && hasActiveExpiry) {
      baseMs = currentExpiresMs;
    } else if (
      payment.card.plan === "PRO" &&
      payment.targetPlan === "BUSINESS" &&
      hasActiveExpiry
    ) {
      const remainingProDays = Math.floor((currentExpiresMs - nowMs) / DAY_MS);
      const proratedBizDays = Math.floor(remainingProDays * (49_000 / 99_000));
      baseMs = nowMs + proratedBizDays * DAY_MS;
    }

    const nextExpiresAt = new Date(baseMs + payment.durationDays * DAY_MS);

    if (payment.promoCode) {
      await tx.subscriptionVoucher
        .updateMany({
          where: { code: payment.promoCode },
          data: { usedCount: { increment: 1 } },
        })
        .catch(() => {});
    }

    const updatedCard = await tx.card.update({
      where: { id: payment.cardId },
      data: {
        plan: payment.targetPlan,
        planExpiresAt: nextExpiresAt,
        proReminderSentAt: null,
      },
      select: { plan: true, planExpiresAt: true },
    });

    // Fire-and-forget official invoice email via Zoho Mail / Resend
    if (payment.card.owner?.email && isEmailConfigured()) {
      sendSubscriptionInvoiceEmail({
        toEmail: payment.card.owner.email,
        ownerName: payment.card.owner.name || "Owner",
        businessName: payment.card.businessName || "TapTic Card",
        orderId: payment.orderId,
        plan: updatedCard.plan,
        billingCycle: payment.billingCycle,
        amount: payment.amount,
        discountAmount: payment.discountAmount,
        promoCode: payment.promoCode,
        paymentType: paymentType || payment.paymentType,
        expiresAt: updatedCard.planExpiresAt,
      }).catch(() => {});
    }

    return {
      activated: true,
      plan: updatedCard.plan,
      planExpiresAt: updatedCard.planExpiresAt,
    };
  });
}
