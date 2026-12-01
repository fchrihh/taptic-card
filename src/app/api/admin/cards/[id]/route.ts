import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { generateActivationCode } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();

  const existing = await prisma.card.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  if (body.action === "reset") {
    await prisma.socialLink.deleteMany({ where: { cardId: id } });
    await prisma.productItem.deleteMany({ where: { cardId: id } });
    await prisma.order.deleteMany({ where: { cardId: id } });

    const resetCard = await prisma.card.update({
      where: { id },
      data: {
        status: "UNACTIVATED",
        activatedAt: null,
        plan: "BASIC",
        planExpiresAt: null,
        hideBranding: false,
        customSlug: null,
        subdomain: null,
        seoTitle: "",
        seoDescription: "",
        seoKeywords: "",
        ownerId: null,
        activationCode: generateActivationCode(),
        businessName: "",
        tagline: "",
        description: "",
        logoUrl: "",
        directReviewMode: false,
        googleReviewUrl: "",
        showPromo: false,
        promoTitle: "",
        promoText: "",
        promoCode: "",
        showHours: false,
        showPayment: false,
        qrisImageUrl: "",
        qrisPayload: "",
        bankName: "",
        bankAccountNumber: "",
        bankAccountHolder: "",
        enableOrdering: false,
        enableTableNumber: false,
        taxPercent: 0,
        serviceChargePercent: 0,
        receiptFooter: "Terima kasih sudah berkunjung!",
        receiptPaperWidth: 58,
        enableWebsite: false,
        websiteConfig: null,
        tableCount: 10,
        wifiSsid: "",
        wifiPassword: "",
        whatsappNumber: "",
        address: "",
        mapsUrl: "",
        viewsCount: 0,
        reviewClicks: 0,
        whatsappClicks: 0,
        socialClicks: 0,
        mapsClicks: 0,
      },
      include: {
        owner: { select: { id: true, name: true, email: true, phone: true } },
      },
    });
    return NextResponse.json({ card: resetCard });
  }

  const updateData: {
    status?: string;
    label?: string | null;
    plan?: string;
    planExpiresAt?: Date | null;
    hideBranding?: boolean;
  } = {};

  if (body.status && ["ACTIVE", "DISABLED", "UNACTIVATED"].includes(body.status)) {
    updateData.status = body.status;
  }
  if (typeof body.label === "string") {
    updateData.label = body.label.trim() || null;
  }

  if (body.planAction) {
    const baseTime =
      existing.plan === "PRO" &&
      existing.planExpiresAt &&
      existing.planExpiresAt.getTime() > Date.now()
        ? existing.planExpiresAt.getTime()
        : Date.now();

    if (body.planAction === "pro_30d") {
      updateData.plan = "PRO";
      updateData.planExpiresAt = new Date(baseTime + 30 * 24 * 60 * 60 * 1000);
    } else if (body.planAction === "pro_1y") {
      updateData.plan = "PRO";
      updateData.planExpiresAt = new Date(baseTime + 365 * 24 * 60 * 60 * 1000);
    } else if (body.planAction === "pro_lifetime") {
      updateData.plan = "PRO";
      updateData.planExpiresAt = null;
    } else if (body.planAction === "basic") {
      updateData.plan = "BASIC";
      updateData.planExpiresAt = null;
      updateData.hideBranding = false;
    }
  }

  const updated = await prisma.card.update({
    where: { id },
    data: updateData,
    include: {
      owner: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  return NextResponse.json({ card: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { id } = await context.params;
  await prisma.card.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
