import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, setSessionCookie } from "@/lib/auth";
import { TRIAL_DAYS } from "@/lib/plans";
import { enforceRateLimit } from "@/lib/rate-limit";

const activateSchema = z.object({
  slug: z.string().min(1, "Kode kartu wajib diisi"),
  activationCode: z.string().min(4, "PIN aktivasi wajib diisi"),
  businessName: z.string().min(2, "Nama usaha minimal 2 karakter"),
  ownerName: z.string().optional(),
  email: z.string().email("Format email tidak valid").optional(),
  phone: z.string().optional(),
  password: z.string().min(6, "Password minimal 6 karakter").optional(),
  useExistingAccount: z.boolean().optional(),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "card-activate", {
    limit: 15,
    windowMs: 15 * 60 * 1000,
    message: "Terlalu banyak percobaan aktivasi kartu. Coba lagi nanti.",
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const parsed = activateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data aktivasi tidak valid" },
        { status: 400 }
      );
    }

    const { slug, activationCode, businessName, ownerName, email, phone, password, useExistingAccount } =
      parsed.data;

    const card = await prisma.card.findUnique({ where: { slug: slug.trim() } });
    if (!card) {
      return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
    }

    if (card.status !== "UNACTIVATED") {
      return NextResponse.json(
        { error: "Kartu ini sudah pernah diaktivasi sebelumnya" },
        { status: 400 }
      );
    }

    const cleanInputPin = activationCode.replace(/\s+/g, "").toUpperCase();
    const cleanCardPin = card.activationCode.replace(/\s+/g, "").toUpperCase();
    if (cleanInputPin !== cleanCardPin) {
      return NextResponse.json(
        { error: "PIN aktivasi salah. Periksa kembali kartu/kemasan Anda." },
        { status: 400 }
      );
    }

    const currentSession = await getSession();
    let ownerId: string;
    let sessionUser: { id: string; email: string; name: string; role: "ADMIN" | "OWNER" };

    if (useExistingAccount && currentSession) {
      const existingUser = await prisma.user.findUnique({
        where: { id: currentSession.userId },
      });
      if (!existingUser) {
        return NextResponse.json({ error: "Sesi akun tidak ditemukan" }, { status: 401 });
      }
      ownerId = existingUser.id;
      sessionUser = {
        id: existingUser.id,
        email: existingUser.email,
        name: existingUser.name,
        role: existingUser.role === "ADMIN" ? "ADMIN" : "OWNER",
      };
    } else {
      if (!email || !password || !ownerName) {
        return NextResponse.json(
          { error: "Nama pemilik, email, dan password wajib diisi untuk membuat akun" },
          { status: 400 }
        );
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existingEmail = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (existingEmail) {
        // Verify password if user already exists, so they can claim another card seamlessly
        const passwordMatch = await bcrypt.compare(password, existingEmail.passwordHash);
        if (!passwordMatch) {
          return NextResponse.json(
            {
              error:
                "Email sudah terdaftar. Masukkan password akun Anda yang benar atau login terlebih dahulu.",
            },
            { status: 409 }
          );
        }
        ownerId = existingEmail.id;
        sessionUser = {
          id: existingEmail.id,
          email: existingEmail.email,
          name: existingEmail.name,
          role: existingEmail.role === "ADMIN" ? "ADMIN" : "OWNER",
        };
      } else {
        const passwordHash = await bcrypt.hash(password, 10);
        const newUser = await prisma.user.create({
          data: {
            name: ownerName.trim(),
            email: normalizedEmail,
            phone: phone?.trim() || null,
            passwordHash,
            role: "OWNER",
          },
        });
        ownerId = newUser.id;
        sessionUser = {
          id: newUser.id,
          email: newUser.email,
          name: newUser.name,
          role: "OWNER",
        };
      }
    }

    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);

    const updatedCard = await prisma.card.update({
      where: { id: card.id },
      data: {
        status: "ACTIVE",
        activatedAt: new Date(),
        plan: "BUSINESS",
        planExpiresAt: trialEndsAt,
        ownerId,
        businessName: businessName.trim(),
        tagline: "Selamat datang di halaman resmi kami",
      },
    });

    await setSessionCookie({
      userId: sessionUser.id,
      email: sessionUser.email,
      name: sessionUser.name,
      role: sessionUser.role,
    });

    return NextResponse.json({
      card: {
        id: updatedCard.id,
        slug: updatedCard.slug,
        businessName: updatedCard.businessName,
      },
    });
  } catch (error) {
    console.error("Activation error:", error);
    return NextResponse.json({ error: "Gagal mengaktivasi kartu" }, { status: 500 });
  }
}
