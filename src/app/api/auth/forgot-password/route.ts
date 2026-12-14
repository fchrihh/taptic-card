import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";
import { isEmailConfigured, sendPasswordResetEmail } from "@/lib/email";
import { getAppBaseUrl } from "@/lib/utils";

const forgotSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid"),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "auth-forgot-email", {
    limit: 5,
    windowMs: 15 * 60 * 1000,
    message: "Terlalu banyak permintaan reset email. Coba lagi 15 menit lagi.",
  });
  if (limited) return limited;

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Server email belum dikonfigurasi. Gunakan tab PIN Kemasan atau hubungi Admin." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email tidak valid" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true },
    });

    // Always return success message even if user not found (prevents email enumeration)
    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      const resetUrl = `${getAppBaseUrl()}/forgot-password?token=${encodeURIComponent(rawToken)}`;
      await sendPasswordResetEmail({
        toEmail: user.email,
        userName: user.name,
        resetUrl,
      });
    }

    return NextResponse.json({
      ok: true,
      message:
        "Jika email tersebut terdaftar di TapTic, tautan reset password (berlaku 15 menit) telah dikirim ke kotak masuk / folder spam Anda.",
    });
  } catch (err) {
    console.error("Forgot password email error:", err);
    return NextResponse.json({ error: "Gagal memproses permintaan" }, { status: 500 });
  }
}
