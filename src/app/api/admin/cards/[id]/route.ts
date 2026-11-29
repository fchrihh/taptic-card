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

    const resetCard = await prisma.card.update({
      where: { id },
      data: {
        status: "UNACTIVATED",
        activatedAt: null,
        ownerId: null,
        activationCode: generateActivationCode(),
        businessName: "",
        tagline: "",
        description: "",
        logoUrl: "",
        googleReviewUrl: "",
        wifiSsid: "",
        wifiPassword: "",
        whatsappNumber: "",
        address: "",
        mapsUrl: "",
        viewsCount: 0,
        reviewClicks: 0,
      },
      include: {
        owner: { select: { id: true, name: true, email: true, phone: true } },
      },
    });
    return NextResponse.json({ card: resetCard });
  }

  const updateData: { status?: string; label?: string | null } = {};
  if (body.status && ["ACTIVE", "DISABLED", "UNACTIVATED"].includes(body.status)) {
    updateData.status = body.status;
  }
  if (typeof body.label === "string") {
    updateData.label = body.label.trim() || null;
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
