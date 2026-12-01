import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { id } = await context.params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, username: true },
  });

  if (!user) {
    return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const customPassword =
    typeof body.newPassword === "string" && body.newPassword.trim().length >= 6
      ? body.newPassword.trim()
      : null;

  const tempPassword =
    customPassword || `taptic${crypto.randomInt(1000, 9999)}`;

  const passwordHash = await bcrypt.hash(tempPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  return NextResponse.json({
    ok: true,
    user: {
      name: user.name,
      email: user.email,
      username: user.username,
    },
    tempPassword,
  });
}
