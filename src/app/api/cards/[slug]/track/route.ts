import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const limited = enforceRateLimit(request, "public-card-track", {
    limit: 60,
    windowMs: 60 * 1000,
    message: "Terlalu banyak permintaan.",
  });
  if (limited) return limited;

  const { slug } = await context.params;
  const body = await request.json().catch(() => ({}));
  const type = String(body?.type || "view");

  const card = await prisma.card.findFirst({
    where: {
      OR: [{ slug }, { customSlug: slug }, { subdomain: slug }],
    },
  });

  if (!card || card.status !== "ACTIVE") {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  let data: Record<string, { increment: number }> = { viewsCount: { increment: 1 } };
  if (type === "review") data = { reviewClicks: { increment: 1 } };
  else if (type === "whatsapp") data = { whatsappClicks: { increment: 1 } };
  else if (type === "social") data = { socialClicks: { increment: 1 } };
  else if (type === "maps") data = { mapsClicks: { increment: 1 } };

  await prisma.card.update({
    where: { id: card.id },
    data,
  });

  return NextResponse.json({ ok: true });
}
