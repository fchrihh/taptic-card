import type { Metadata } from "next";
import { AlertCircle, Ban } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { isCardBusiness, isCardPro } from "@/lib/plans";
import { isValidQrisPayload } from "@/lib/qris";
import { parseVariants } from "@/lib/variants";
import { parseWifiNetworks } from "@/lib/wifi";
import { safeJsonLdStringify } from "@/lib/security";
import { getAppBaseUrl } from "@/lib/utils";
import { parseWebsiteConfig, type BlogBlock, type FaqBlock } from "@/lib/website";
import WebsiteRenderer from "@/components/website/WebsiteRenderer";
import type { PublicCardData } from "@/components/PublicCardView";

export const dynamic = "force-dynamic";

function getRootDomain(): string {
  const explicit = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase();
  if (explicit) return explicit;
  try {
    return new URL(getAppBaseUrl()).hostname
      .replace(/^www\./, "")
      .toLowerCase();
  } catch {
    return "taptic.my.id";
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}): Promise<Metadata> {
  const { subdomain } = await params;
  const sub = decodeURIComponent(subdomain).trim().toLowerCase();
  const bareDomain = sub.replace(/^www\./, "");

  const card = await prisma.card.findFirst({
    where: {
      OR: [
        { subdomain: sub },
        { customDomain: sub },
        { customDomain: bareDomain },
        { customSlug: sub },
        { slug: sub },
      ],
    },
    include: {
      products: { select: { name: true }, take: 8 },
    },
  });

  if (!card || card.status !== "ACTIVE" || !isCardPro(card) || !card.enableWebsite) {
    return {
      title: "Website Tidak Ditemukan — TapTic",
      robots: { index: false, follow: false },
    };
  }

  const rootDomain = getRootDomain();
  const canonicalUrl =
    isCardBusiness(card) && card.customDomain
      ? `https://${card.customDomain}`
      : card.subdomain
        ? `https://${card.subdomain}.${rootDomain}`
        : `${getAppBaseUrl()}/site/${card.slug}`;

  const parsedCfg = parseWebsiteConfig(card.websiteConfig, card.businessName, card.tagline);

  const businessName = card.businessName.trim() || "Website Resmi";
  const tagline = card.tagline.trim();
  const title =
    card.seoTitle.trim() ||
    (tagline ? `${businessName} — ${tagline}` : `${businessName} | Website Resmi`);

  const topProducts = card.products.map((p) => p.name).filter(Boolean).slice(0, 5);
  const autoDesc = [
    card.description.trim() || tagline || `Website resmi ${businessName}.`,
    topProducts.length > 0 ? `Tersedia: ${topProducts.join(", ")}.` : "",
    card.address.trim() ? `Lokasi: ${card.address.trim()}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const description = (card.seoDescription.trim() || autoDesc).slice(0, 160);

  const keywordSet = new Set<string>();
  if (card.seoKeywords.trim()) {
    card.seoKeywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean)
      .forEach((k) => keywordSet.add(k));
  }
  keywordSet.add(businessName);
  if (tagline) keywordSet.add(tagline);
  topProducts.forEach((p) => keywordSet.add(p));

  const iconUrl = parsedCfg.faviconUrl?.trim() || card.logoUrl.trim() || "/favicon-taptic.png";
  const ogImage = parsedCfg.ogImageUrl?.trim() || card.logoUrl.trim() || "/logo-taptic.png";

  return {
    title,
    description,
    keywords: Array.from(keywordSet),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    icons: {
      icon: iconUrl,
      shortcut: iconUrl,
      apple: iconUrl,
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: canonicalUrl,
      siteName: businessName,
      title,
      description,
      images: [{ url: ogImage, alt: businessName }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function SubdomainWebsitePage({
  params,
  searchParams,
}: {
  params: Promise<{ subdomain: string }>;
  searchParams: Promise<{ meja?: string }>;
}) {
  const { subdomain } = await params;
  const query = await searchParams;
  const sub = decodeURIComponent(subdomain).trim().toLowerCase();
  const bareDomain = sub.replace(/^www\./, "");
  const initialTable = (query.meja || "").trim();

  const card = await prisma.card.findFirst({
    where: {
      OR: [
        { subdomain: sub },
        { customDomain: sub },
        { customDomain: bareDomain },
        { customSlug: sub },
        { slug: sub },
      ],
    },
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
          <h1 className="mt-4 text-xl font-bold text-slate-900">Website Tidak Ditemukan</h1>
          <p className="mt-2 text-sm text-slate-500">
            Subdomain <span className="font-mono font-semibold">{sub}</span> belum terdaftar.
          </p>
          <a
            href={getAppBaseUrl()}
            className="mt-6 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Kembali ke TapTic
          </a>
        </div>
      </div>
    );
  }

  if (card.status !== "ACTIVE" || !isCardPro(card) || !card.enableWebsite) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <Ban className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Website Belum Dipublikasikan</h1>
          <p className="mt-2 text-sm text-slate-500">
            Website bisnis ini belum diaktifkan di Website Builder atau paket PRO sedang tidak aktif.
          </p>
          {card.status === "ACTIVE" && (
            <a
              href={`${getAppBaseUrl()}/c/${card.customSlug || card.slug}`}
              className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
            >
              Buka Kartu Pintar {card.businessName || ""}
            </a>
          )}
        </div>
      </div>
    );
  }

  const isBiz = isCardBusiness(card);

  const publicData: PublicCardData = {
    slug: card.customSlug || card.slug,
    businessName: card.businessName,
    tagline: card.tagline,
    description: card.description,
    logoUrl: card.logoUrl,
    accentColor: card.accentColor,
    theme: (card.theme === "dark" || card.theme === "warm" ? card.theme : "clean") as
      | "clean"
      | "dark"
      | "warm",
    hideBranding: card.hideBranding,
    showGoogleReview: card.showGoogleReview,
    googleReviewUrl: card.googleReviewUrl,
    googleReviewText: card.googleReviewText,
    showPromo: card.showPromo,
    promoTitle: card.promoTitle,
    promoText: card.promoText,
    promoCode: card.promoCode,
    promoDiscountType: (isBiz &&
    (card.promoDiscountType === "PERCENT" || card.promoDiscountType === "NOMINAL")
      ? card.promoDiscountType
      : "NONE") as "NONE" | "PERCENT" | "NOMINAL",
    promoDiscountValue: isBiz ? card.promoDiscountValue : 0,
    promoMinOrder: isBiz ? card.promoMinOrder : 0,
    enableLoyalty: card.enableLoyalty,
    loyaltyTarget: card.loyaltyTarget,
    loyaltyReward: card.loyaltyReward,
    loyaltyMinOrder: card.loyaltyMinOrder,
    showHours: card.showHours,
    openTime: card.openTime,
    closeTime: card.closeTime,
    openDays: card.openDays,
    showPayment: card.showPayment,
    qrisImageUrl: card.qrisImageUrl,
    hasDynamicQris: isBiz && isValidQrisPayload(card.qrisPayload),
    bankName: card.bankName,
    bankAccountNumber: card.bankAccountNumber,
    bankAccountHolder: card.bankAccountHolder,
    enableOrdering: isBiz && card.enableOrdering,
    enableTableNumber: isBiz && card.enableOrdering && card.enableTableNumber,
    enableUniqueCode: isBiz && card.enableOrdering && card.enableUniqueCode,
    taxPercent: card.taxPercent,
    serviceChargePercent: card.serviceChargePercent,
    tableCount: card.tableCount,
    initialTable,
    showWifi: card.showWifi,
    wifiSsid: card.wifiSsid,
    wifiPassword: card.wifiPassword,
    wifiSecurity: card.wifiSecurity,
    wifiNetworks: parseWifiNetworks(card.wifiList, card.wifiSsid, card.wifiPassword, card.wifiSecurity),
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
      stock: p.stock ?? null,
      variants: parseVariants(p.variants),
    })),
  };

  const websiteConfig = parseWebsiteConfig(card.websiteConfig, card.businessName, card.tagline);
  const rootDomain = getRootDomain();
  const siteUrl = card.subdomain
    ? `https://${card.subdomain}.${rootDomain}`
    : `${getAppBaseUrl()}/site/${card.slug}`;

  // Build Rich JSON-LD Structured Data Graph for Maximum Google SEO
  const graph: Record<string, unknown>[] = [
    {
      "@type": "LocalBusiness",
      "@id": `${siteUrl}#business`,
      name: card.businessName || "Website Resmi",
      description: card.seoDescription || card.description || card.tagline,
      url: siteUrl,
      ...(card.logoUrl ? { image: card.logoUrl, logo: card.logoUrl } : {}),
      ...(card.whatsappNumber ? { telephone: card.whatsappNumber } : {}),
      ...(card.address
        ? {
            address: {
              "@type": "PostalAddress",
              streetAddress: card.address,
              addressCountry: "ID",
            },
          }
        : {}),
      ...(card.socials.length > 0
        ? { sameAs: card.socials.map((s) => s.url).filter(Boolean) }
        : {}),
      ...(card.products.some((p) => p.isAvailable && p.price > 0)
        ? {
            hasOfferCatalog: {
              "@type": "OfferCatalog",
              name: card.catalogTitle || "Katalog Produk & Menu",
              itemListElement: card.products
                .filter((p) => p.isAvailable && p.price > 0)
                .slice(0, 30)
                .map((p) => ({
                  "@type": "Offer",
                  priceCurrency: "IDR",
                  price: p.price,
                  availability: "https://schema.org/InStock",
                  url: siteUrl,
                  itemOffered: {
                    "@type": "Product",
                    name: p.name,
                    ...(p.description ? { description: p.description } : {}),
                    ...(p.imageUrl
                      ? { image: p.imageUrl }
                      : card.logoUrl
                      ? { image: card.logoUrl }
                      : {}),
                    offers: {
                      "@type": "Offer",
                      url: siteUrl,
                      priceCurrency: "IDR",
                      price: p.price,
                      availability: "https://schema.org/InStock",
                    },
                  },
                })),
            },
          }
        : {}),
    },
  ];

  // Auto-generate FAQPage Schema if website has visible FAQ blocks
  const faqBlocks = websiteConfig.blocks.filter(
    (b): b is FaqBlock =>
      b.type === "faq" && b.visible && Array.isArray(b.items) && b.items.length > 0
  );
  if (faqBlocks.length > 0) {
    const questions = faqBlocks.flatMap((fb) => fb.items).filter((q) => q?.question && q?.answer);
    if (questions.length > 0) {
      graph.push({
        "@type": "FAQPage",
        mainEntity: questions.map((q) => ({
          "@type": "Question",
          name: q.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: q.answer,
          },
        })),
      });
    }
  }

  // Auto-generate BlogPosting Schema if website has visible Blog posts
  const blogBlocks = websiteConfig.blocks.filter(
    (b): b is BlogBlock =>
      b.type === "blog" && b.visible && Array.isArray(b.posts) && b.posts.length > 0
  );
  for (const bb of blogBlocks) {
    for (const post of bb.posts.slice(0, 10)) {
      if (!post?.title) continue;
      graph.push({
        "@type": "BlogPosting",
        headline: post.title,
        articleBody: post.content || post.excerpt,
        ...(post.imageUrl ? { image: post.imageUrl } : {}),
        author: { "@type": "Organization", name: card.businessName || "Owner" },
        publisher: { "@type": "Organization", name: card.businessName || "TapTic" },
      });
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  const safeGaId =
    websiteConfig.gaMeasurementId && /^G-[A-Z0-9]{6,16}$/i.test(websiteConfig.gaMeasurementId)
      ? websiteConfig.gaMeasurementId.toUpperCase()
      : "";
  const safeMetaId =
    websiteConfig.metaPixelId && /^\d{10,20}$/.test(websiteConfig.metaPixelId)
      ? websiteConfig.metaPixelId
      : "";
  const safeTiktokId =
    websiteConfig.tiktokPixelId && /^[A-Z0-9]{10,30}$/i.test(websiteConfig.tiktokPixelId)
      ? websiteConfig.tiktokPixelId
      : "";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
      />
      {safeGaId && (
        <>
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${safeGaId}`} />
          <script
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${safeGaId}');`,
            }}
          />
        </>
      )}
      {safeMetaId && (
        <script
          dangerouslySetInnerHTML={{
            __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${safeMetaId}');fbq('track','PageView');`,
          }}
        />
      )}
      {safeTiktokId && (
        <script
          dangerouslySetInnerHTML={{
            __html: `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${safeTiktokId}');ttq.page();}(window,document,'ttq');`,
          }}
        />
      )}
      <WebsiteRenderer card={publicData} config={websiteConfig} />
    </>
  );
}
