import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";
import { parseDeliveryConfig } from "@/lib/delivery";

const platformRuleSchema = z.object({
  enabled: z.boolean(),
  commissionPct: z.number().min(0).max(80),
  markupPct: z.number().min(0).max(80),
});

const settingsSchema = z.object({
  taxPercent: z.number().int().min(0).max(100).optional(),
  serviceChargePercent: z.number().int().min(0).max(100).optional(),
  receiptFooter: z.string().max(200).optional(),
  receiptPaperWidth: z
    .number()
    .refine((v) => v === 58 || v === 80, "Lebar kertas harus 58 atau 80")
    .optional(),
  posPin: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || /^\d{4,6}$/.test(v), "PIN Kasir harus 4–6 digit angka (atau kosongkan)")
    .optional(),
  deliveryConfig: z
    .object({
      GOFOOD: platformRuleSchema,
      GRABFOOD: platformRuleSchema,
      SHOPEEFOOD: platformRuleSchema,
    })
    .optional(),
  rotateWebhookSecret: z.boolean().optional(),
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

  const nextSecret = parsed.data.rotateWebhookSecret
    ? `tp_del_${crypto.randomBytes(16).toString("hex")}`
    : undefined;

  const updated = await prisma.card.update({
    where: { id },
    data: {
      ...(parsed.data.taxPercent !== undefined ? { taxPercent: parsed.data.taxPercent } : {}),
      ...(parsed.data.serviceChargePercent !== undefined
        ? { serviceChargePercent: parsed.data.serviceChargePercent }
        : {}),
      ...(parsed.data.receiptFooter !== undefined
        ? { receiptFooter: parsed.data.receiptFooter.trim() }
        : {}),
      ...(parsed.data.receiptPaperWidth !== undefined
        ? { receiptPaperWidth: parsed.data.receiptPaperWidth }
        : {}),
      ...(parsed.data.posPin !== undefined ? { posPin: parsed.data.posPin } : {}),
      ...(parsed.data.deliveryConfig !== undefined
        ? { deliveryConfig: JSON.stringify(parsed.data.deliveryConfig) }
        : {}),
      ...(nextSecret ? { deliveryWebhookSecret: nextSecret } : {}),
    },
    select: {
      taxPercent: true,
      serviceChargePercent: true,
      receiptFooter: true,
      receiptPaperWidth: true,
      posPin: true,
      deliveryConfig: true,
      deliveryWebhookSecret: true,
    },
  });

  return NextResponse.json({
    settings: {
      ...updated,
      deliveryConfig: parseDeliveryConfig(updated.deliveryConfig),
    },
  });
}
