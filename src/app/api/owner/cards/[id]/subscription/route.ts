import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  activateSubscriptionFromPayment,
  fetchMidtransTransactionStatus,
  getMidtransConfig,
  isMidtransPaidStatus,
} from "@/lib/midtrans";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const { id } = await context.params;
  const card = await prisma.card.findUnique({
    where: { id },
    select: { id: true, ownerId: true, plan: true, planExpiresAt: true },
  });

  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const syncOrderId = (searchParams.get("syncOrderId") || "").trim();
  let latestPlan = card.plan;
  let latestPlanExpiresAt = card.planExpiresAt;
  let syncedStatus: string | null = null;

  if (syncOrderId) {
    const targetPayment = await prisma.subscriptionPayment.findFirst({
      where: { orderId: syncOrderId, cardId: id },
    });
    if (targetPayment && targetPayment.status === "PENDING") {
      const mtStatus = await fetchMidtransTransactionStatus(syncOrderId);
      if (mtStatus) {
        if (
          isMidtransPaidStatus(mtStatus.transactionStatus, mtStatus.fraudStatus) &&
          mtStatus.grossAmount === targetPayment.amount
        ) {
          const res = await activateSubscriptionFromPayment(syncOrderId, mtStatus.paymentType);
          if (res.activated) {
            syncedStatus = "PAID";
            if (res.plan) latestPlan = res.plan;
            if (res.planExpiresAt !== undefined) latestPlanExpiresAt = res.planExpiresAt;
          }
        } else if (["expire", "cancel", "deny"].includes(mtStatus.transactionStatus)) {
          const nextSt = mtStatus.transactionStatus === "expire" ? "EXPIRED" : "FAILED";
          await prisma.subscriptionPayment.update({
            where: { id: targetPayment.id },
            data: { status: nextSt, paymentType: mtStatus.paymentType },
          });
          syncedStatus = nextSt;
        }
      }
    } else if (targetPayment) {
      syncedStatus = targetPayment.status;
    }
  }

  const payments = await prisma.subscriptionPayment.findMany({
    where: { cardId: id },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      orderId: true,
      targetPlan: true,
      billingCycle: true,
      durationDays: true,
      amount: true,
      status: true,
      snapToken: true,
      snapRedirectUrl: true,
      paymentType: true,
      paidAt: true,
      createdAt: true,
    },
  });

  const cfg = getMidtransConfig();

  return NextResponse.json({
    configured: cfg.configured,
    clientKey: cfg.clientKey,
    isProduction: cfg.isProduction,
    plan: latestPlan,
    planExpiresAt: latestPlanExpiresAt ? latestPlanExpiresAt.toISOString() : null,
    syncedStatus,
    payments: payments.map((p) => ({
      ...p,
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
    })),
  });
}
