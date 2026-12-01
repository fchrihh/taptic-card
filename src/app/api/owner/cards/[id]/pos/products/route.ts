import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const products = await prisma.productItem.findMany({
    where: { cardId: id },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      description: true,
      imageUrl: true,
      isAvailable: true,
      isFeatured: true,
    },
  });

  return NextResponse.json({ products });
}
