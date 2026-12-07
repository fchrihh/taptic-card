import Link from "next/link";
import { redirect } from "next/navigation";
import { Crown, Lock } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPosStaffSession } from "@/lib/pos-auth";
import { prisma } from "@/lib/prisma";
import { buildUpgradeWhatsAppUrl, isCardBusiness } from "@/lib/plans";
import PosPinGate from "@/components/pos/PosPinGate";
import KdsBoard from "@/components/pos/KdsBoard";

export const dynamic = "force-dynamic";

export default async function KdsPage({
  params,
}: {
  params: Promise<{ cardId: string }>;
}) {
  const { cardId } = await params;
  const session = await getSession();
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    select: {
      id: true,
      slug: true,
      ownerId: true,
      businessName: true,
      logoUrl: true,
      plan: true,
      planExpiresAt: true,
      posPin: true,
    },
  });

  if (!card) redirect("/dashboard");

  const isOwner = Boolean(session && (card.ownerId === session.userId || session.role === "ADMIN"));
  const staff = !isOwner && card.posPin.trim() ? await getPosStaffSession(card.id) : null;

  if (!isOwner && !staff) {
    if (card.posPin.trim()) {
      return (
        <PosPinGate
          cardId={card.id}
          businessName={card.businessName || "TapTic KDS"}
          logoUrl={card.logoUrl}
        />
      );
    }
    redirect("/login");
  }

  if (!isCardBusiness(card)) {
    const waUrl = buildUpgradeWhatsAppUrl(card.slug, card.businessName, "BUSINESS");
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-white">
        <div className="w-full max-w-md rounded-3xl border border-indigo-500/40 bg-slate-900 p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold">Layar Dapur (KDS) Khusus BUSINESS</h1>
          <p className="mt-2 text-sm text-slate-300">
            Upgrade kartu <strong>{card.businessName || card.slug}</strong> ke paket TapTic BUSINESS
            untuk membuka Layar Dapur (KDS), Layar TV Antrean, dan Kasir POS.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-500"
            >
              <Crown className="h-4 w-4" /> Upgrade ke TapTic BUSINESS
            </a>
            <Link
              href="/dashboard"
              className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <KdsBoard
      cardId={card.id}
      businessName={card.businessName}
      logoUrl={card.logoUrl}
    />
  );
}
