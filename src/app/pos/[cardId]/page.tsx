import Link from "next/link";
import { redirect } from "next/navigation";
import { Crown, Lock, ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPosStaffSession } from "@/lib/pos-auth";
import { prisma } from "@/lib/prisma";
import { buildUpgradeWhatsAppUrl, isCardBusiness } from "@/lib/plans";
import { parseVariants } from "@/lib/variants";
import { parseDeliveryConfig } from "@/lib/delivery";
import PosApp from "@/components/pos/PosApp";
import PosPinGate from "@/components/pos/PosPinGate";
import type { PosCardInfo, PosProduct } from "@/lib/pos";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kasir POS — TapTic",
  robots: { index: false, follow: false },
};

export default async function PosPage({
  params,
}: {
  params: Promise<{ cardId: string }>;
}) {
  const { cardId } = await params;
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: { products: { orderBy: { sortOrder: "asc" } } },
  });

  if (!card) {
    redirect("/dashboard");
  }

  const session = await getSession();
  const isOwner = Boolean(session && (card.ownerId === session.userId || session.role === "ADMIN"));
  const staffSession = !isOwner && card.posPin.trim() ? await getPosStaffSession(card.id) : null;

  if (!isOwner && !staffSession) {
    if (card.posPin.trim() && isCardBusiness(card)) {
      return (
        <PosPinGate
          cardId={card.id}
          businessName={card.businessName}
          logoUrl={card.logoUrl}
        />
      );
    }
    redirect("/login");
  }

  if (!isCardBusiness(card)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-3xl border border-indigo-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            Kasir POS Khusus Paket BUSINESS
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Kelola pesanan online &amp; kasir dalam satu layar: papan antrean dapur bersuara,
            QRIS Dinamis, PIN kasir karyawan, cetak struk thermal Bluetooth &amp; Email, tutup shift
            kasir, serta laporan laba bersih (HPP).
          </p>
          <a
            href={buildUpgradeWhatsAppUrl(card.slug, card.businessName, "BUSINESS")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700"
          >
            <Crown className="h-4 w-4" /> Upgrade ke TapTic BUSINESS via WA
          </a>
          <div>
            <Link
              href="/dashboard"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const info: PosCardInfo = {
    id: card.id,
    slug: card.customSlug || card.slug,
    businessName: card.businessName,
    address: card.address,
    whatsappNumber: card.whatsappNumber,
    logoUrl: card.logoUrl,
    accentColor: card.accentColor,
    qrisPayload: card.qrisPayload,
    qrisImageUrl: card.qrisImageUrl,
    bankName: card.bankName,
    bankAccountNumber: card.bankAccountNumber,
    bankAccountHolder: card.bankAccountHolder,
    enableTableNumber: card.enableTableNumber,
    tableCount: card.tableCount,
    taxPercent: card.taxPercent,
    serviceChargePercent: card.serviceChargePercent,
    receiptFooter: card.receiptFooter,
    receiptPaperWidth: card.receiptPaperWidth,
    posPin: isOwner ? card.posPin : undefined,
    deliveryConfig: parseDeliveryConfig(card.deliveryConfig),
    deliveryWebhookSecret: isOwner ? card.deliveryWebhookSecret : undefined,
  };

  const products: PosProduct[] = card.products.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    costPrice: p.costPrice,
    description: p.description,
    imageUrl: p.imageUrl,
    isAvailable: p.isAvailable,
    isFeatured: p.isFeatured,
    stock: p.stock ?? null,
    variants: parseVariants(p.variants),
  }));

  return (
    <PosApp
      card={info}
      initialProducts={products}
      userName={isOwner ? session!.name : staffSession!.staffName}
      isStaff={!isOwner}
      dashboardHref={isOwner && session!.role === "ADMIN" ? "/admin" : "/dashboard"}
    />
  );
}
