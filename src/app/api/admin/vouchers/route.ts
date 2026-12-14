import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const createVoucherSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Kode promo minimal 3 karakter")
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/, "Kode hanya boleh huruf, angka, _ atau -"),
  description: z.string().trim().max(200).optional().default(""),
  discountType: z.enum(["PERCENT", "NOMINAL"]),
  discountValue: z.number().int().min(1),
  maxUses: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().nullable().optional(),
});

const patchVoucherSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const parsed = createVoucherSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data voucher tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const code = d.code.toUpperCase();
  if (d.discountType === "PERCENT" && d.discountValue > 90) {
    return NextResponse.json({ error: "Diskon persentase maksimal 90%" }, { status: 400 });
  }

  const existing = await prisma.subscriptionVoucher.findUnique({ where: { code } });
  if (existing) {
    return NextResponse.json({ error: `Kode "${code}" sudah ada` }, { status: 409 });
  }

  let expiresAt: Date | null = null;
  if (d.expiresAt) {
    const dt = new Date(d.expiresAt);
    if (!Number.isNaN(dt.getTime())) expiresAt = dt;
  }

  const voucher = await prisma.subscriptionVoucher.create({
    data: {
      code,
      description: d.description,
      discountType: d.discountType,
      discountValue: d.discountValue,
      maxUses: d.maxUses ?? null,
      expiresAt,
      isActive: true,
    },
  });

  return NextResponse.json({ voucher });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const parsed = patchVoucherSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }

  const voucher = await prisma.subscriptionVoucher.update({
    where: { id: parsed.data.id },
    data: { isActive: parsed.data.isActive },
  });

  return NextResponse.json({ voucher });
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json({ error: "ID voucher wajib diisi" }, { status: 400 });
  }

  await prisma.subscriptionVoucher.delete({ where: { id } }).catch(() => {});
  return NextResponse.json({ ok: true });
}
