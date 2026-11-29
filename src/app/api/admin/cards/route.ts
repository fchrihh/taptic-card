import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { generateActivationCode, generateCardSlug } from "@/lib/utils";

const createBatchSchema = z.object({
  count: z.number().int().min(1).max(50).default(1),
  label: z.string().max(100).optional(),
  customSlug: z.string().regex(/^[a-z0-9-]+$/).min(3).max(32).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const cards = await prisma.card.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      owner: {
        select: { id: true, name: true, email: true, phone: true },
      },
      _count: {
        select: { socials: true, products: true },
      },
    },
  });

  return NextResponse.json({ cards });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createBatchSchema.safeParse({
      count: Number(body.count || 1),
      label: body.label || undefined,
      customSlug: body.customSlug ? String(body.customSlug).trim().toLowerCase() : undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const { count, label, customSlug } = parsed.data;
    const created = [];

    for (let i = 0; i < count; i++) {
      let slug = count === 1 && customSlug ? customSlug : generateCardSlug(8);
      // Ensure unique slug
      while (await prisma.card.findUnique({ where: { slug } })) {
        slug = generateCardSlug(8);
      }

      const card = await prisma.card.create({
        data: {
          slug,
          activationCode: generateActivationCode(),
          label: label ? (count > 1 ? `${label} #${i + 1}` : label) : null,
          status: "UNACTIVATED",
        },
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
      created.push(card);
    }

    return NextResponse.json({ cards: created }, { status: 201 });
  } catch (error) {
    console.error("Create cards error:", error);
    return NextResponse.json({ error: "Gagal membuat kartu baru" }, { status: 500 });
  }
}
