import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const body = await request.json().catch(() => ({}));
  const type = body?.type === "review" ? "review" : "view";

  const card = await prisma.card.findUnique({ where: { slug } });
  if (!card || card.status !== "ACTIVE") {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  await prisma.card.update({
    where: { id: card.id },
    data: type === "review" ? { reviewClicks: { increment: 1 } } : { viewsCount: { increment: 1 } },
  });

  return NextResponse.json({ ok: true });
}
