import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isCardBusiness } from "@/lib/plans";
import { setPosStaffCookie } from "@/lib/pos-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  pin: z.string().trim().min(4, "PIN minimal 4 digit").max(20),
  staffName: z.string().trim().min(1, "Nama kasir wajib diisi").max(60),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  const limited = enforceRateLimit(request, "pos-pin-login", {
    limit: 15,
    windowMs: 10 * 60 * 1000,
    message: "Terlalu banyak percobaan PIN Kasir. Coba lagi beberapa menit lagi.",
  });
  if (limited) return limited;

  const { cardId } = await context.params;
  const limitedByCard = enforceRateLimit(request, `pos-pin-login:${cardId}`, {
    limit: 10,
    windowMs: 10 * 60 * 1000,
    message: "Terlalu banyak percobaan PIN untuk kartu ini. Coba lagi beberapa menit lagi.",
  });
  if (limitedByCard) return limitedByCard;

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  }

  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card || !isCardBusiness(card)) {
    return NextResponse.json({ error: "Kasir POS tidak tersedia" }, { status: 404 });
  }

  if (!card.posPin.trim()) {
    return NextResponse.json(
      { error: "PIN Kasir belum diaktifkan oleh Owner di Pengaturan POS" },
      { status: 403 }
    );
  }

  const inputBuf = Buffer.from(parsed.data.pin);
  const actualBuf = Buffer.from(card.posPin.trim());
  const pinMatches =
    inputBuf.length === actualBuf.length && crypto.timingSafeEqual(inputBuf, actualBuf);
  if (!pinMatches) {
    return NextResponse.json({ error: "PIN Kasir salah!" }, { status: 401 });
  }

  await setPosStaffCookie(card.id, parsed.data.staffName, card.posPin.trim());
  return NextResponse.json({ ok: true, staffName: parsed.data.staffName });
}
