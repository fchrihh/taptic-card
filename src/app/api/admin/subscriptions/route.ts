import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [paidAll, paidThisMonth, payments, expiringCards, vouchers] = await Promise.all([
    prisma.subscriptionPayment.aggregate({
      where: { status: "PAID" },
      _sum: { amount: true },
      _count: { id: true },
    }),
    prisma.subscriptionPayment.aggregate({
      where: { status: "PAID", paidAt: { gte: startOfMonth } },
      _sum: { amount: true },
      _count: { id: true },
    }),
    prisma.subscriptionPayment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        card: {
          select: {
            slug: true,
            businessName: true,
            owner: { select: { name: true, email: true } },
          },
        },
      },
    }),
    prisma.card.findMany({
      where: {
        plan: { in: ["PRO", "BUSINESS"] },
        planExpiresAt: { gte: now, lte: in7Days },
      },
      orderBy: { planExpiresAt: "asc" },
      select: {
        id: true,
        slug: true,
        businessName: true,
        plan: true,
        planExpiresAt: true,
        owner: { select: { name: true, email: true, phone: true } },
      },
    }),
    prisma.subscriptionVoucher.findMany({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    summary: {
      totalRevenue: paidAll._sum.amount || 0,
      totalPaidCount: paidAll._count.id || 0,
      monthRevenue: paidThisMonth._sum.amount || 0,
      monthPaidCount: paidThisMonth._count.id || 0,
      expiringCount: expiringCards.length,
    },
    payments: payments.map((p) => ({
      id: p.id,
      orderId: p.orderId,
      targetPlan: p.targetPlan,
      billingCycle: p.billingCycle,
      amount: p.amount,
      promoCode: p.promoCode,
      discountAmount: p.discountAmount,
      status: p.status,
      paymentType: p.paymentType,
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
      cardSlug: p.card.slug,
      businessName: p.card.businessName || p.card.slug,
      ownerName: p.card.owner?.name || "-",
      ownerEmail: p.card.owner?.email || "-",
    })),
    expiringCards: expiringCards.map((c) => ({
      id: c.id,
      slug: c.slug,
      businessName: c.businessName || c.slug,
      plan: c.plan,
      planExpiresAt: c.planExpiresAt ? c.planExpiresAt.toISOString() : null,
      ownerName: c.owner?.name || "-",
      ownerEmail: c.owner?.email || "-",
      ownerPhone: c.owner?.phone || "",
    })),
    vouchers: vouchers.map((v) => ({
      id: v.id,
      code: v.code,
      description: v.description,
      discountType: v.discountType,
      discountValue: v.discountValue,
      maxUses: v.maxUses,
      usedCount: v.usedCount,
      isActive: v.isActive,
      expiresAt: v.expiresAt ? v.expiresAt.toISOString() : null,
      createdAt: v.createdAt.toISOString(),
    })),
  });
}
