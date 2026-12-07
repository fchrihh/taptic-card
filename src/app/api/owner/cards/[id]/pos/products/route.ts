import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { parseVariants } from "@/lib/variants";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const rawProducts = await prisma.productItem.findMany({
    where: { cardId: id },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      costPrice: true,
      description: true,
      imageUrl: true,
      isAvailable: true,
      isFeatured: true,
      stock: true,
      variants: true,
    },
  });

  const products = rawProducts.map((p) => ({
    ...p,
    stock: p.stock ?? null,
    variants: parseVariants(p.variants),
  }));

  return NextResponse.json({ products });
}
