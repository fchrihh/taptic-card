import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import type { Card } from "@prisma/client";
import { prisma } from "./prisma";
import { getSession, type SessionPayload } from "./auth";
import { isCardBusiness } from "./plans";
import { hashPosPinFingerprint } from "./security";

export const POS_STAFF_COOKIE = "taptic_pos_staff";
const STAFF_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET wajib dikonfigurasi di environment production.");
    }
    return new TextEncoder().encode("dev-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

async function isHttpsRequest(): Promise<boolean> {
  try {
    const h = await headers();
    const proto = h.get("x-forwarded-proto") || "";
    if (proto.split(",")[0].trim() === "https") return true;
    const cf = h.get("cf-visitor") || "";
    if (cf.includes('"https"')) return true;
  } catch {
    // fallback
  }
  return false;
}

export interface PosStaffSession {
  cardId: string;
  staffName: string;
  pinFp?: string;
}

export async function setPosStaffCookie(cardId: string, staffName: string, posPin?: string) {
  const pinFp = posPin ? hashPosPinFingerprint(posPin) : undefined;
  const token = await new SignJWT({ cardId, staffName, ...(pinFp ? { pinFp } : {}) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(POS_STAFF_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: STAFF_MAX_AGE,
    expires: new Date(Date.now() + STAFF_MAX_AGE * 1000),
  });
}

export async function clearPosStaffCookie() {
  const cookieStore = await cookies();
  cookieStore.set(POS_STAFF_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getPosStaffSession(
  cardId: string,
  expectedPosPin?: string
): Promise<PosStaffSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(POS_STAFF_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.cardId !== cardId || typeof payload.staffName !== "string") return null;
    const pinFp = typeof payload.pinFp === "string" ? payload.pinFp : undefined;
    if (expectedPosPin && expectedPosPin.trim().length >= 4) {
      const expectedFp = hashPosPinFingerprint(expectedPosPin);
      if (!pinFp || pinFp !== expectedFp) return null;
    }
    return { cardId: String(payload.cardId), staffName: payload.staffName, pinFp };
  } catch {
    return null;
  }
}

export type PosAccess =
  | { ok: true; session: SessionPayload; card: Card; isStaff: boolean }
  | { ok: false; response: NextResponse };

/**
 * Ensures the caller is logged in as Owner/Admin OR authenticated via Staff PIN for this card,
 * and the card has an active PRO plan.
 */
export async function requirePosAccess(
  cardId: string,
  opts: { ownerOnly?: boolean } = {}
): Promise<PosAccess> {
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 }),
    };
  }

  const session = await getSession();
  if (session && (card.ownerId === session.userId || session.role === "ADMIN")) {
    if (!isCardBusiness(card)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Fitur Kasir POS hanya tersedia untuk paket TapTic BUSINESS" },
          { status: 403 }
        ),
      };
    }
    return { ok: true, session, card, isStaff: false };
  }

  if (!opts.ownerOnly && card.posPin.trim().length >= 4) {
    const staff = await getPosStaffSession(cardId, card.posPin);
    if (staff) {
      if (!isCardBusiness(card)) {
        return {
          ok: false,
          response: NextResponse.json(
            { error: "Fitur Kasir POS hanya tersedia untuk paket TapTic BUSINESS" },
            { status: 403 }
          ),
        };
      }
      return {
        ok: true,
        session: {
          userId: "staff",
          email: "",
          role: "OWNER",
          name: staff.staffName,
        },
        card,
        isStaff: true,
      };
    }
  }

  return {
    ok: false,
    response: NextResponse.json({ error: "Silakan login atau masukkan PIN Kasir" }, { status: 401 }),
  };
}
