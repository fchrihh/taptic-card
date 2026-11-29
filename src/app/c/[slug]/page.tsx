import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, Ban } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import CardActivationForm from "@/components/CardActivationForm";
import PublicCardView, { PublicCardData } from "@/components/PublicCardView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const card = await prisma.card.findUnique({
    where: { slug },
    select: {
      status: true,
      businessName: true,
      tagline: true,
      description: true,
      logoUrl: true,
    },
  });

  if (!card) {
    return {
      title: "Kartu Tidak Ditemukan — TapTic",
    };
  }

  if (card.status === "UNACTIVATED") {
    return {
      title: "Aktivasi Kartu — TapTic",
    };
  }

  if (card.status === "DISABLED") {
    return {
      title: "Kartu Sedang Nonaktif — TapTic",
    };
  }

  const businessName = card.businessName.trim() || "Kartu Bisnis";
  const tagline = card.tagline.trim();
  const title = tagline ? `${businessName} — ${tagline}` : businessName;
  const description = card.description.trim() || tagline || `Halaman resmi ${businessName}`;
  const iconUrl = card.logoUrl.trim() || "/favicon-taptic.png";

  return {
    title,
    description,
    icons: {
      icon: iconUrl,
      shortcut: iconUrl,
      apple: iconUrl,
    },
    openGraph: {
      title,
      description,
      ...(card.logoUrl.trim() ? { images: [card.logoUrl.trim()] } : {}),
    },
  };
}

export default async function CardSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const card = await prisma.card.findUnique({
    where: { slug },
    include: {
      socials: { orderBy: { sortOrder: "asc" } },
      products: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!card) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-slate-400" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Kartu Tidak Ditemukan</h1>
          <p className="mt-2 text-sm text-slate-500">
            Tautan kartu <span className="font-mono font-semibold">/c/{slug}</span> tidak terdaftar
            di sistem kami.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  // If card has NOT been activated yet -> show Activation Page directly!
  if (card.status === "UNACTIVATED") {
    const session = await getSession();
    return (
      <CardActivationForm
        initialSlug={card.slug}
        isLoggedIn={Boolean(session)}
        loggedInEmail={session?.email || ""}
      />
    );
  }

  // If card is temporarily disabled
  if (card.status === "DISABLED") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <Ban className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Kartu Sedang Nonaktif</h1>
          <p className="mt-2 text-sm text-slate-500">
            Kartu bisnis ini sedang dinonaktifkan sementara oleh pemilik atau administrator.
          </p>
        </div>
      </div>
    );
  }

  const publicData: PublicCardData = {
    slug: card.slug,
    businessName: card.businessName,
    tagline: card.tagline,
    description: card.description,
    logoUrl: card.logoUrl,
    accentColor: card.accentColor,
    theme: (card.theme === "dark" || card.theme === "warm" ? card.theme : "clean") as
      | "clean"
      | "dark"
      | "warm",
    showGoogleReview: card.showGoogleReview,
    googleReviewUrl: card.googleReviewUrl,
    googleReviewText: card.googleReviewText,
    showWifi: card.showWifi,
    wifiSsid: card.wifiSsid,
    wifiPassword: card.wifiPassword,
    wifiSecurity: card.wifiSecurity,
    showContact: card.showContact,
    whatsappNumber: card.whatsappNumber,
    whatsappMessage: card.whatsappMessage,
    address: card.address,
    mapsUrl: card.mapsUrl,
    showSocials: card.showSocials,
    showCatalog: card.showCatalog,
    catalogTitle: card.catalogTitle,
    socials: card.socials.map((s) => ({
      id: s.id,
      platform: s.platform,
      label: s.label,
      url: s.url,
    })),
    products: card.products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      description: p.description,
      imageUrl: p.imageUrl,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
    })),
  };

  return <PublicCardView card={publicData} />;
}
