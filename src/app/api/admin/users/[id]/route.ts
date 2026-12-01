import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const updateUserSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(100),
  email: z.string().email("Format email tidak valid"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9._-]{3,30}$/,
      "Username harus 3–30 karakter (huruf kecil, angka, titik, garis bawah, atau strip)"
    )
    .or(z.literal("")),
  phone: z.string().max(30).optional().default(""),
  role: z.enum(["ADMIN", "OWNER"]).optional(),
  newPassword: z.string().optional().default(""),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const username = parsed.data.username ? parsed.data.username.trim().toLowerCase() : null;
    const newPassword = parsed.data.newPassword?.trim() || "";

    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password baru minimal 6 karakter" },
        { status: 400 }
      );
    }

    const dupEmail = await prisma.user.findUnique({ where: { email } });
    if (dupEmail && dupEmail.id !== id) {
      return NextResponse.json(
        { error: "Email tersebut sudah dipakai akun lain" },
        { status: 409 }
      );
    }

    if (username) {
      const dupUsername = await prisma.user.findUnique({ where: { username } });
      if (dupUsername && dupUsername.id !== id) {
        return NextResponse.json(
          { error: "Username tersebut sudah dipakai akun lain" },
          { status: 409 }
        );
      }
    }

    // Prevent admin from accidentally removing their own ADMIN role
    const nextRole =
      id === session.userId ? existing.role : parsed.data.role || existing.role;

    const updateData: {
      name: string;
      email: string;
      username: string | null;
      phone: string | null;
      role: string;
      passwordHash?: string;
    } = {
      name: parsed.data.name.trim(),
      email,
      username,
      phone: parsed.data.phone?.trim() || null,
      role: nextRole,
    };

    if (newPassword) {
      updateData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: {
          select: { cards: true },
        },
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json({ error: "Gagal memperbarui user" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { id } = await context.params;
  if (id === session.userId) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus akun Super Admin yang sedang login" },
      { status: 400 }
    );
  }

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
