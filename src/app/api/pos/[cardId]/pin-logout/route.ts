import { NextResponse } from "next/server";
import { clearPosStaffCookie } from "@/lib/pos-auth";

export async function POST() {
  await clearPosStaffCookie();
  return NextResponse.json({ ok: true });
}
