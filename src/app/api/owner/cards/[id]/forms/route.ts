import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const patchSchema = z.object({
  submissionId: z.string().min(1),
  status: z.enum(["NEW", "READ", "DONE"]),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const { id } = await context.params;
  const card = await prisma.card.findUnique({
    where: { id },
    select: { id: true, ownerId: true },
  });

  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  const [submissions, unreadCount] = await Promise.all([
    prisma.formSubmission.findMany({
      where: { cardId: id },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.formSubmission.count({
      where: { cardId: id, status: "NEW" },
    }),
  ]);

  return NextResponse.json({
    unreadCount,
    submissions: submissions.map((s) => {
      let entries: { label: string; value: string }[] = [];
      try {
        const parsed = JSON.parse(s.payload);
        if (Array.isArray(parsed)) entries = parsed;
      } catch {
        // ignore invalid payload
      }
      return {
        id: s.id,
        formTitle: s.formTitle,
        senderName: s.senderName,
        senderContact: s.senderContact,
        entries,
        status: s.status,
        createdAt: s.createdAt.toISOString(),
      };
    }),
  });
}

export async function PATCH(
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
    select: { id: true, ownerId: true },
  });
  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }

  const updated = await prisma.formSubmission.updateMany({
    where: { id: parsed.data.submissionId, cardId: id },
    data: { status: parsed.data.status },
  });
  if (updated.count === 0) {
    return NextResponse.json({ error: "Pesan tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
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
    select: { id: true, ownerId: true },
  });
  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const submissionId = (searchParams.get("submissionId") || "").trim();
  if (!submissionId) {
    return NextResponse.json({ error: "ID pesan wajib diisi" }, { status: 400 });
  }

  await prisma.formSubmission.deleteMany({
    where: { id: submissionId, cardId: id },
  });

  return NextResponse.json({ ok: true });
}
