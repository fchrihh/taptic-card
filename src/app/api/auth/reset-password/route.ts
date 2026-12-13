import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

const resetSchema = z
  .object({
    slug: z.string().min(1, "Kode kartu wajib diisi"),
    email: z.string().trim().email("Email akun terdaftar wajib diisi"),
    activationCode: z.string().min(4, "PIN aktivasi wajib diisi"),
    newPassword: z.string().min(6, "Password baru minimal 6 karakter"),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Konfirmasi password baru tidak cocok",
    path: ["confirmPassword"],
  });

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "auth-reset", {
    limit: 10,
    windowMs: 15 * 60 * 1000,
    message: "Terlalu banyak percobaan reset password. Coba lagi nanti.",
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const { slug, email, activationCode, newPassword } = parsed.data;

    const card = await prisma.card.findUnique({
      where: { slug: slug.trim() },
      include: {
        owner: {
          select: { id: true, email: true, role: true, name: true },
        },
      },
    });

    if (!card || !card.owner) {
      return NextResponse.json(
        { error: "Data verifikasi tidak cocok. Periksa kode kartu, email, dan PIN aktivasi Anda." },
        { status: 400 }
      );
    }

    // Never allow PIN-based reset for ADMIN accounts
    if (card.owner.role === "ADMIN") {
      return NextResponse.json(
        { error: "Reset password akun Admin tidak dapat dilakukan lewat formulir ini." },
        { status: 403 }
      );
    }

    if (card.owner.email.trim().toLowerCase() !== email.trim().toLowerCase()) {
      return NextResponse.json(
        { error: "Data verifikasi tidak cocok. Periksa kode kartu, email, dan PIN aktivasi Anda." },
        { status: 400 }
      );
    }

    const cleanInputPin = activationCode.replace(/\s+/g, "").toUpperCase();
    const cleanCardPin = card.activationCode.replace(/\s+/g, "").toUpperCase();
    if (cleanInputPin !== cleanCardPin) {
      return NextResponse.json(
        { error: "Data verifikasi tidak cocok. Periksa kode kartu, email, dan PIN aktivasi Anda." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: card.owner.id },
      data: { passwordHash },
    });

    return NextResponse.json({
      ok: true,
      account: {
        name: card.owner.name,
      },
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ error: "Gagal mereset password" }, { status: 500 });
  }
}
