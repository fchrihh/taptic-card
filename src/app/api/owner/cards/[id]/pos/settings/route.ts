import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";

const settingsSchema = z.object({
  taxPercent: z.number().int().min(0).max(100),
  serviceChargePercent: z.number().int().min(0).max(100),
  receiptFooter: z.string().max(200),
  receiptPaperWidth: z.number().refine((v) => v === 58 || v === 80, "Lebar kertas harus 58 atau 80"),
  posPin: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || /^\d{4,6}$/.test(v), "PIN Kasir harus 4–6 digit angka (atau kosongkan)")
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requirePosAccess(id, { ownerOnly: true });
  if (!access.ok) return access.response;

  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Pengaturan tidak valid" },
      { status: 400 }
    );
  }

  const updated = await prisma.card.update({
    where: { id },
    data: {
      taxPercent: parsed.data.taxPercent,
      serviceChargePercent: parsed.data.serviceChargePercent,
      receiptFooter: parsed.data.receiptFooter.trim(),
      receiptPaperWidth: parsed.data.receiptPaperWidth,
      ...(parsed.data.posPin !== undefined ? { posPin: parsed.data.posPin } : {}),
    },
    select: {
      taxPercent: true,
      serviceChargePercent: true,
      receiptFooter: true,
      receiptPaperWidth: true,
      posPin: true,
    },
  });

  return NextResponse.json({ settings: updated });
}
