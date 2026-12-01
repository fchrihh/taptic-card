import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";

const schema = z.object({ isAvailable: z.boolean() });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; productId: string }> }
) {
  const { id, productId } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }

  const product = await prisma.productItem.findFirst({ where: { id: productId, cardId: id } });
  if (!product) {
    return NextResponse.json({ error: "Menu tidak ditemukan" }, { status: 404 });
  }

  const updated = await prisma.productItem.update({
    where: { id: productId },
    data: { isAvailable: parsed.data.isAvailable },
  });

  return NextResponse.json({ product: updated });
}
