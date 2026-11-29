import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import OwnerDashboard, { OwnerCardData } from "@/components/OwnerDashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ activated?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const params = await searchParams;

  const cards = await prisma.card.findMany({
    where: { ownerId: session.userId },
    orderBy: { createdAt: "desc" },
    include: {
      socials: { orderBy: { sortOrder: "asc" } },
      products: { orderBy: { sortOrder: "asc" } },
    },
  });

  const serialized: OwnerCardData[] = cards.map((c) => ({
    id: c.id,
    slug: c.slug,
    status: c.status,
    businessName: c.businessName,
    tagline: c.tagline,
    description: c.description,
    logoUrl: c.logoUrl,
    accentColor: c.accentColor,
    theme: (c.theme === "dark" || c.theme === "warm" ? c.theme : "clean") as
      | "clean"
      | "dark"
      | "warm",
    showGoogleReview: c.showGoogleReview,
    googleReviewUrl: c.googleReviewUrl,
    googleReviewText: c.googleReviewText,
    showWifi: c.showWifi,
    wifiSsid: c.wifiSsid,
    wifiPassword: c.wifiPassword,
    wifiSecurity: (c.wifiSecurity === "WEP" || c.wifiSecurity === "nopass"
      ? c.wifiSecurity
      : "WPA") as "WPA" | "WEP" | "nopass",
    showContact: c.showContact,
    whatsappNumber: c.whatsappNumber,
    whatsappMessage: c.whatsappMessage,
    address: c.address,
    mapsUrl: c.mapsUrl,
    showSocials: c.showSocials,
    showCatalog: c.showCatalog,
    catalogTitle: c.catalogTitle,
    viewsCount: c.viewsCount,
    reviewClicks: c.reviewClicks,
    socials: c.socials.map((s) => ({
      platform: s.platform,
      label: s.label,
      url: s.url,
    })),
    products: c.products.map((p) => ({
      name: p.name,
      category: p.category,
      price: p.price,
      description: p.description,
      imageUrl: p.imageUrl,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
    })),
  }));

  return (
    <OwnerDashboard
      initialCards={serialized}
      userName={session.name}
      userRole={session.role}
      justActivatedSlug={params.activated}
    />
  );
}
