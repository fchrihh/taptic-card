import { NextResponse } from "next/server";
import dns from "dns/promises";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isCardBusiness } from "@/lib/plans";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const { id } = await context.params;
  const card = await prisma.card.findUnique({
    where: { id },
    select: {
      id: true,
      ownerId: true,
      plan: true,
      planExpiresAt: true,
      customDomain: true,
    },
  });

  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  if (!isCardBusiness(card)) {
    return NextResponse.json(
      { error: "Custom Domain Sendiri khusus untuk paket TapTic BUSINESS." },
      { status: 403 }
    );
  }

  const domain = (card.customDomain || "").trim().toLowerCase();
  if (!domain) {
    return NextResponse.json(
      { verified: false, message: "Belum ada custom domain yang disimpan." },
      { status: 400 }
    );
  }

  const rootDomain =
    (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "taptic.my.id").trim().toLowerCase();

  let cnameRecords: string[] = [];
  let aRecords: string[] = [];
  try {
    cnameRecords = await dns.resolveCname(domain);
  } catch {
    // Domain might use A record or Cloudflare proxied CNAME flattening
  }
  try {
    aRecords = await dns.resolve4(domain);
  } catch {
    // No A records
  }

  let rootARecords: string[] = [];
  try {
    rootARecords = await dns.resolve4(rootDomain);
  } catch {
    // ignore
  }

  const cnameMatched = cnameRecords.some(
    (c) => c.toLowerCase().replace(/\.$/, "") === rootDomain || c.toLowerCase().endsWith(`.${rootDomain}`)
  );
  const ipMatched =
    aRecords.length > 0 && rootARecords.length > 0 && aRecords.some((ip) => rootARecords.includes(ip));
  const verified = cnameMatched || ipMatched;

  return NextResponse.json({
    domain,
    target: rootDomain,
    verified,
    cnameRecords,
    aRecords,
    message: verified
      ? `DNS ${domain} sudah mengarah ke ${rootDomain}! Website siap diakses lewat domain Anda.`
      : `DNS ${domain} belum mengarah ke ${rootDomain}. Pastikan Anda menambahkan CNAME ke ${rootDomain} lalu tunggu propagasi 5–30 menit.`,
  });
}
