import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isCardBusiness, isCardPro, PLAN_LIMITS } from "@/lib/plans";
import { serializeVariants } from "@/lib/variants";
import { serializeWifiNetworks } from "@/lib/wifi";
import { RESERVED_SUBDOMAINS, sanitizeHttpUrl } from "@/lib/security";

const socialSchema = z.object({
  platform: z.string().min(1),
  label: z.string().min(1),
  url: z.string().min(1),
});

const variantOptionSchema = z.object({
  id: z.string().default(""),
  label: z.string().max(60).default(""),
  priceDelta: z.number().int().min(0).max(100_000_000).default(0),
});

const variantGroupSchema = z.object({
  id: z.string().default(""),
  name: z.string().max(60).default(""),
  required: z.boolean().default(false),
  multiple: z.boolean().default(false),
  options: z.array(variantOptionSchema).default([]),
});

const productSchema = z.object({
  name: z.string().min(1),
  category: z.string().default("Umum"),
  price: z.number().int().min(0).default(0),
  costPrice: z.number().int().min(0).default(0),
  description: z.string().default(""),
  imageUrl: z.string().default(""),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  stock: z.number().int().min(0).max(999_999).nullable().optional().default(null),
  variants: z.array(variantGroupSchema).optional().default([]),
});

const updateCardSchema = z.object({
  businessName: z.string().min(1, "Nama usaha wajib diisi").max(120),
  tagline: z.string().max(160).default(""),
  description: z.string().max(500).default(""),
  logoUrl: z.string().default(""),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563eb"),
  theme: z.enum(["clean", "dark", "warm"]).default("clean"),
  hideBranding: z.boolean().default(false),
  customSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9-]{3,40}$/,
      "Link cantik harus 3–40 karakter (huruf kecil, angka, atau tanda strip -)"
    )
    .or(z.literal(""))
    .default(""),
  subdomain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9-]{3,40}$/,
      "Subdomain harus 3–40 karakter (huruf kecil, angka, atau tanda strip -)"
    )
    .or(z.literal(""))
    .default(""),

  seoTitle: z.string().max(120).default(""),
  seoDescription: z.string().max(300).default(""),
  seoKeywords: z.string().max(250).default(""),

  showGoogleReview: z.boolean().default(true),
  directReviewMode: z.boolean().default(false),
  googleReviewUrl: z.string().default(""),
  googleReviewText: z.string().max(100).default("Beri Ulasan Bintang 5 di Google"),

  showPromo: z.boolean().default(false),
  promoTitle: z.string().max(120).default(""),
  promoText: z.string().max(300).default(""),
  promoCode: z.string().max(50).default(""),
  promoDiscountType: z.enum(["NONE", "PERCENT", "NOMINAL"]).default("NONE"),
  promoDiscountValue: z.number().int().min(0).max(100_000_000).default(0),
  promoMinOrder: z.number().int().min(0).max(100_000_000).default(0),

  showHours: z.boolean().default(false),
  openTime: z.string().max(10).default("09:00"),
  closeTime: z.string().max(10).default("21:00"),
  openDays: z.string().max(30).default("1,2,3,4,5,6,0"),

  showPayment: z.boolean().default(false),
  qrisImageUrl: z.string().max(300).default(""),
  qrisPayload: z.string().max(600).default(""),
  bankName: z.string().max(80).default(""),
  bankAccountNumber: z.string().max(60).default(""),
  bankAccountHolder: z.string().max(100).default(""),

  enableOrdering: z.boolean().default(false),
  enableTableNumber: z.boolean().default(false),
  enableUniqueCode: z.boolean().default(true),
  tableCount: z.number().int().min(1).max(200).default(10),

  showWifi: z.boolean().default(false),
  wifiSsid: z.string().max(80).default(""),
  wifiPassword: z.string().max(80).default(""),
  wifiSecurity: z.enum(["WPA", "WEP", "nopass"]).default("WPA"),
  wifiNetworks: z
    .array(
      z.object({
        id: z.string().max(40).default(""),
        label: z.string().max(60).default(""),
        ssid: z.string().max(80).default(""),
        password: z.string().max(80).default(""),
        security: z.enum(["WPA", "WEP", "nopass"]).default("WPA"),
      })
    )
    .max(10)
    .optional(),

  showContact: z.boolean().default(true),
  whatsappNumber: z.string().max(30).default(""),
  whatsappMessage: z.string().max(300).default(""),
  address: z.string().max(300).default(""),
  mapsUrl: z.string().default(""),

  showSocials: z.boolean().default(true),
  showCatalog: z.boolean().default(true),
  catalogTitle: z.string().max(100).default("Katalog Produk & Menu"),

  enableLoyalty: z.boolean().default(false),
  loyaltyTarget: z.number().int().min(2).max(50).default(10),
  loyaltyReward: z.string().max(200).default("Gratis 1 Menu Pilihan"),
  loyaltyMinOrder: z.number().int().min(0).max(100000000).default(0),

  socials: z.array(socialSchema).default([]),
  products: z.array(productSchema).default([]),
});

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
    include: {
      socials: { orderBy: { sortOrder: "asc" } },
      products: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!card || (card.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ card });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.card.findUnique({ where: { id } });

  if (!existing || (existing.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateCardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const { socials, products, customSlug, subdomain, wifiNetworks, ...cardFields } = parsed.data;
    const isPro = isCardPro(existing);
    const isBiz = isCardBusiness(existing);

    const allowedWifiInput =
      wifiNetworks !== undefined
        ? isPro
          ? wifiNetworks.slice(0, PLAN_LIMITS.PRO.maxWifi)
          : wifiNetworks.slice(0, PLAN_LIMITS.BASIC.maxWifi)
        : undefined;

    const normalizedWifiList =
      allowedWifiInput !== undefined ? serializeWifiNetworks(allowedWifiInput) : undefined;
    const primaryWifi =
      allowedWifiInput && allowedWifiInput.find((w) => w.ssid.trim().length > 0);
    const wifiFieldsPatch =
      allowedWifiInput !== undefined
        ? {
            wifiList: normalizedWifiList,
            wifiSsid: primaryWifi ? primaryWifi.ssid.trim() : "",
            wifiPassword: primaryWifi ? primaryWifi.password : "",
            wifiSecurity: primaryWifi ? primaryWifi.security : "WPA",
          }
        : {};

    const normalizedCustomSlug = isPro && customSlug ? customSlug.trim().toLowerCase() : null;
    const normalizedSubdomain = isPro && subdomain ? subdomain.trim().toLowerCase() : null;

    if (normalizedCustomSlug) {
      const conflict = await prisma.card.findFirst({
        where: {
          id: { not: id },
          OR: [
            { slug: normalizedCustomSlug },
            { customSlug: normalizedCustomSlug },
            { subdomain: normalizedCustomSlug },
          ],
        },
      });
      if (conflict) {
        return NextResponse.json(
          { error: `Link cantik "/c/${normalizedCustomSlug}" sudah dipakai kartu lain.` },
          { status: 409 }
        );
      }
    }

    if (normalizedSubdomain) {
      if (RESERVED_SUBDOMAINS.has(normalizedSubdomain)) {
        return NextResponse.json(
          { error: `Subdomain "${normalizedSubdomain}" tidak tersedia untuk digunakan.` },
          { status: 400 }
        );
      }
      const subConflict = await prisma.card.findFirst({
        where: {
          id: { not: id },
          OR: [
            { subdomain: normalizedSubdomain },
            { slug: normalizedSubdomain },
            { customSlug: normalizedSubdomain },
          ],
        },
      });
      if (subConflict) {
        return NextResponse.json(
          { error: `Subdomain "${normalizedSubdomain}" sudah dipakai usaha lain.` },
          { status: 409 }
        );
      }
    }

    // Enforce 3-Tier limits on the server side (BASIC < PRO < BUSINESS)
    const safeCardFields = isBiz
      ? {
          ...cardFields,
          ...wifiFieldsPatch,
          customSlug: normalizedCustomSlug,
          subdomain: normalizedSubdomain,
        }
      : isPro
      ? {
          ...cardFields,
          ...wifiFieldsPatch,
          customSlug: normalizedCustomSlug,
          subdomain: normalizedSubdomain,
          enableOrdering: false,
          enableTableNumber: false,
          promoDiscountType: "NONE" as const,
          promoDiscountValue: 0,
        }
      : {
          ...cardFields,
          ...wifiFieldsPatch,
          customSlug: existing.customSlug,
          subdomain: existing.subdomain,
          theme: "clean" as const,
          hideBranding: false,
          directReviewMode: false,
          promoDiscountType: "NONE" as const,
          promoDiscountValue: 0,
          showHours: false,
          showPayment: false,
          enableOrdering: false,
          enableTableNumber: false,
          enableLoyalty: false,
        };

    const allowedSocials = isPro
      ? socials
      : socials.slice(0, PLAN_LIMITS.BASIC.maxSocials);

    const allowedProducts = isPro
      ? products
      : products.slice(0, PLAN_LIMITS.BASIC.maxProducts);

    // Sanitize user-supplied URLs to block javascript:/data: schemes
    if (safeCardFields.googleReviewUrl) {
      safeCardFields.googleReviewUrl = sanitizeHttpUrl(safeCardFields.googleReviewUrl);
    }
    if (safeCardFields.mapsUrl) {
      safeCardFields.mapsUrl = sanitizeHttpUrl(safeCardFields.mapsUrl);
    }
    if (safeCardFields.logoUrl) {
      safeCardFields.logoUrl = sanitizeHttpUrl(safeCardFields.logoUrl, { allowRelative: true });
    }
    if (safeCardFields.qrisImageUrl) {
      safeCardFields.qrisImageUrl = sanitizeHttpUrl(safeCardFields.qrisImageUrl, { allowRelative: true });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.socialLink.deleteMany({ where: { cardId: id } });
      await tx.productItem.deleteMany({ where: { cardId: id } });

      return tx.card.update({
        where: { id },
        data: {
          ...safeCardFields,
          socials: {
            create: allowedSocials
              .map((s, idx) => ({
                platform: s.platform,
                label: s.label.trim(),
                url: sanitizeHttpUrl(s.url) || s.url.trim(),
                sortOrder: idx,
              }))
              .filter((s) => /^https?:\/\//i.test(s.url)),
          },
          products: {
            create: allowedProducts.map((p, idx) => ({
              name: p.name.trim(),
              category: p.category.trim() || "Umum",
              price: p.price,
              costPrice: p.costPrice ?? 0,
              description: p.description.trim(),
              imageUrl: p.imageUrl.trim(),
              isAvailable: p.stock === 0 ? false : p.isAvailable,
              isFeatured: p.isFeatured,
              stock: p.stock ?? null,
              variants: serializeVariants(p.variants),
              sortOrder: idx,
            })),
          },
        },
        include: {
          socials: { orderBy: { sortOrder: "asc" } },
          products: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    return NextResponse.json({ card: updated });
  } catch (error) {
    console.error("Update card error:", error);
    return NextResponse.json({ error: "Gagal menyimpan perubahan kartu" }, { status: 500 });
  }
}
