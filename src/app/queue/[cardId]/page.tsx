import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { isCardBusiness } from "@/lib/plans";
import QueueDisplay from "@/components/pos/QueueDisplay";

export const dynamic = "force-dynamic";

export default async function QueueTvPage({
  params,
}: {
  params: Promise<{ cardId: string }>;
}) {
  const { cardId } = await params;
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    select: {
      id: true,
      status: true,
      plan: true,
      planExpiresAt: true,
      businessName: true,
      logoUrl: true,
    },
  });

  if (!card || card.status !== "ACTIVE" || !isCardBusiness(card)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-center text-white">
        <div className="max-w-sm rounded-3xl border border-slate-800 bg-slate-900 p-8">
          <AlertCircle className="mx-auto h-12 w-12 text-slate-500" />
          <h1 className="mt-4 text-lg font-bold">Layar Antrean Tidak Aktif</h1>
          <p className="mt-1 text-xs text-slate-400">
            Layar Antrean TV hanya tersedia untuk kartu TapTic BUSINESS yang aktif.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-slate-900"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <QueueDisplay
      cardId={card.id}
      businessName={card.businessName}
      logoUrl={card.logoUrl}
    />
  );
}
