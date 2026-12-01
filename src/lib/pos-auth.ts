import { NextResponse } from "next/server";
import type { Card } from "@prisma/client";
import { prisma } from "./prisma";
import { getSession, type SessionPayload } from "./auth";
import { isCardPro } from "./plans";

export type PosAccess =
  | { ok: true; session: SessionPayload; card: Card }
  | { ok: false; response: NextResponse };

/**
 * Ensures the caller is logged in, owns the card (or is ADMIN), and the card has an active PRO plan.
 */
export async function requirePosAccess(cardId: string): Promise<PosAccess> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 }),
    };
  }

  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 }),
    };
  }

  if (!isCardPro(card)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Fitur Kasir POS hanya tersedia untuk paket PRO" },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session, card };
}
