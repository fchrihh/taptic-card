import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { isCardPro } from "@/lib/plans";
import { getAppBaseUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppBaseUrl();

  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/demo`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/activate`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  try {
    const activeCards = await prisma.card.findMany({
      where: { status: "ACTIVE" },
      select: {
        slug: true,
        customSlug: true,
        subdomain: true,
        enableWebsite: true,
        plan: true,
        planExpiresAt: true,
        updatedAt: true,
      },
      take: 500,
    });

    for (const card of activeCards) {
      const pro = isCardPro(card);
      const preferredSlug = pro && card.customSlug ? card.customSlug : card.slug;
      entries.push({
        url: `${baseUrl}/c/${preferredSlug}`,
        lastModified: card.updatedAt,
        changeFrequency: "weekly",
        priority: pro ? 0.7 : 0.5,
      });

      // Use same-host /site/[subdomain] path so sitemap stays 100% valid per Google Sitemap Protocol
      if (pro && card.enableWebsite && card.subdomain) {
        entries.push({
          url: `${baseUrl}/site/${card.subdomain}`,
          lastModified: card.updatedAt,
          changeFrequency: "daily",
          priority: 0.8,
        });
      }
    }
  } catch {
    // Fallback if DB is not reachable during static build
  }

  return entries;
}
