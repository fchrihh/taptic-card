import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { ACTIVE_STATUSES } from "@/lib/pos";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requirePosAccess(id);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const fromRaw = url.searchParams.get("from");
  const toRaw = url.searchParams.get("to");
  const includeActive = url.searchParams.get("active") === "1";
  const takeRaw = Number(url.searchParams.get("take") || 100);
  const take = Math.min(Math.max(Number.isFinite(takeRaw) ? takeRaw : 100, 1), 5000);

  const createdAt: Prisma.DateTimeFilter = {};
  if (fromRaw && !Number.isNaN(new Date(fromRaw).getTime())) createdAt.gte = new Date(fromRaw);
  if (toRaw && !Number.isNaN(new Date(toRaw).getTime())) createdAt.lte = new Date(toRaw);
  const hasRange = Object.keys(createdAt).length > 0;

  const where: Prisma.OrderWhereInput = includeActive
    ? {
        cardId: id,
        OR: [{ status: { in: ACTIVE_STATUSES } }, hasRange ? { createdAt } : {}],
      }
    : { cardId: id, ...(hasRange ? { createdAt } : {}) };

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take,
    include: { items: true },
  });

  return NextResponse.json({ orders });
}
