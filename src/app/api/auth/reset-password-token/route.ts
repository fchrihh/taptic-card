import crypto from "crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

const resetTokenSchema = z
  .object({
    token: z.string().trim().min(20, "Token reset tidak valid"),
    newPassword: z.string().min(6, "Password baru minimal 6 karakter"),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "auth-reset-token", {
    limit: 10,
    windowMs: 15 * 60 * 1000,
    message: "Terlalu banyak percobaan reset password. Coba lagi nanti.",
  });
  if (limited) return limited;

  try {
    const body = await request.json().catch(() => null);
    const parsed = resetTokenSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, name: true } } },
    });

    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Tautan reset password sudah kedaluwarsa atau pernah digunakan. Silakan minta ulang." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);

    await prisma.$transaction([
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      account: { name: record.user.name },
    });
  } catch (err) {
    console.error("Reset password token error:", err);
    return NextResponse.json({ error: "Gagal mereset password" }, { status: 500 });
  }
}
