import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isCardBusiness, isCardPro } from "@/lib/plans";
import { RESERVED_SUBDOMAINS, sanitizeHttpUrl } from "@/lib/security";

const saveWebsiteSchema = z.object({
  enableWebsite: z.boolean(),
  subdomain: z.string().max(40).optional(),
  customDomain: z.string().max(120).optional(),
  seoTitle: z.string().max(120).optional(),
  seoDescription: z.string().max(300).optional(),
  seoKeywords: z.string().max(250).optional(),
  config: z.object({
    preset: z.enum([
      "clean",
      "warm",
      "dark",
      "vibrant",
      "editorial",
      "emerald",
      "midnight",
      "terracotta",
    ]),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    bgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    font: z.enum(["sans", "serif", "rounded"]),
    buttonStyle: z.enum(["pill", "rounded", "sharp"]),
    navCtaText: z.string().max(40).default(""),
    navCtaUrl: z
      .string()
      .max(300)
      .default("")
      .transform((v) => sanitizeHttpUrl(v, { allowHash: true, allowRelative: true })),
    showFloatingWa: z.boolean().optional().default(true),
    showPromoStrip: z.boolean().optional().default(true),
    ogImageUrl: z
      .string()
      .max(500)
      .optional()
      .default("")
      .transform((v) => sanitizeHttpUrl(v, { allowRelative: true })),
    faviconUrl: z
      .string()
      .max(500)
      .optional()
      .default("")
      .transform((v) => sanitizeHttpUrl(v, { allowRelative: true })),
    gaMeasurementId: z
      .string()
      .trim()
      .max(32)
      .optional()
      .default("")
      .refine((v) => !v || /^G-[A-Z0-9]{6,16}$/i.test(v), "Format GA4 harus G-XXXXXXXXXX"),
    metaPixelId: z
      .string()
      .trim()
      .max(32)
      .optional()
      .default("")
      .refine((v) => !v || /^\d{10,20}$/.test(v), "Meta Pixel ID harus berupa 10–20 digit angka"),
    tiktokPixelId: z
      .string()
      .trim()
      .max(40)
      .optional()
      .default("")
      .refine((v) => !v || /^[A-Z0-9]{10,30}$/i.test(v), "TikTok Pixel ID tidak valid"),
    navbar: z
      .object({
        visible: z.boolean().default(true),
        sticky: z.boolean().default(true),
        style: z.enum(["auto", "light", "dark"]).default("auto"),
        brandText: z.string().max(80).default(""),
        showLogo: z.boolean().default(true),
        showHours: z.boolean().default(true),
        linksMode: z.enum(["auto", "custom"]).default("auto"),
        customLinks: z
          .array(
            z.object({
              label: z.string().max(40).default(""),
              url: z
                .string()
                .max(300)
                .default("")
                .transform((v) => sanitizeHttpUrl(v, { allowHash: true, allowRelative: true })),
            })
          )
          .max(10)
          .default([]),
      })
      .optional(),
    footer: z
      .object({
        visible: z.boolean().default(true),
        style: z.enum(["auto", "light", "dark"]).default("auto"),
        tagline: z.string().max(200).default(""),
        copyrightText: z.string().max(150).default(""),
        links: z
          .array(
            z.object({
              label: z.string().max(40).default(""),
              url: z
                .string()
                .max(300)
                .default("")
                .transform((v) => sanitizeHttpUrl(v, { allowHash: true, allowRelative: true })),
            })
          )
          .max(10)
          .default([]),
      })
      .optional(),
    blocks: z.array(z.record(z.any())).max(30),
  }),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.card.findUnique({
    where: { id },
    select: {
      id: true,
      ownerId: true,
      plan: true,
      planExpiresAt: true,
      subdomain: true,
    },
  });

  if (!existing || (existing.ownerId !== session.userId && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }

  if (!isCardPro(existing)) {
    return NextResponse.json(
      { error: "Website Builder khusus paket TapTic PRO ke atas" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = saveWebsiteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Konfigurasi website tidak valid" },
      { status: 400 }
    );
  }

  let normalizedSubdomain: string | null | undefined = undefined;
  if (parsed.data.subdomain !== undefined) {
    const rawSub = parsed.data.subdomain
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .replace(/^-+|-+$/g, "");

    if (rawSub.length === 0) {
      normalizedSubdomain = null;
    } else {
      if (rawSub.length < 3) {
        return NextResponse.json(
          { error: "Subdomain minimal 3 karakter huruf/angka (contoh: kopisenja)" },
          { status: 400 }
        );
      }
      if (RESERVED_SUBDOMAINS.has(rawSub)) {
        return NextResponse.json(
          { error: `Subdomain "${rawSub}" tidak dapat digunakan oleh toko.` },
          { status: 400 }
        );
      }
      const conflict = await prisma.card.findFirst({
        where: {
          id: { not: id },
          OR: [{ subdomain: rawSub }, { slug: rawSub }, { customSlug: rawSub }],
        },
        select: { id: true },
      });
      if (conflict) {
        return NextResponse.json(
          { error: `Subdomain "${rawSub}" sudah dipakai usaha lain.` },
          { status: 409 }
        );
      }
      normalizedSubdomain = rawSub;
    }
  }

  let normalizedCustomDomain: string | null | undefined = undefined;
  if (parsed.data.customDomain !== undefined) {
    const rawDomain = parsed.data.customDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/:\d+$/, "")
      .replace(/^\.+|\.+$/g, "");

    if (!rawDomain) {
      normalizedCustomDomain = null;
    } else {
      if (!isCardBusiness(existing)) {
        return NextResponse.json(
          { error: "Custom Domain Sendiri khusus paket TapTic BUSINESS." },
          { status: 403 }
        );
      }
      const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "taptic.my.id")
        .trim()
        .toLowerCase();
      if (
        !/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/.test(rawDomain) ||
        rawDomain === rootDomain ||
        rawDomain.endsWith(`.${rootDomain}`)
      ) {
        return NextResponse.json(
          { error: "Masukkan domain milik Anda sendiri yang valid (contoh: kopisenja.com)." },
          { status: 400 }
        );
      }
      const conflictDom = await prisma.card.findFirst({
        where: { id: { not: id }, customDomain: rawDomain },
        select: { id: true },
      });
      if (conflictDom) {
        return NextResponse.json(
          { error: `Domain "${rawDomain}" sudah digunakan usaha lain.` },
          { status: 409 }
        );
      }
      normalizedCustomDomain = rawDomain;
    }
  }

  const serialized = JSON.stringify(parsed.data.config);
  if (serialized.length > 500_000) {
    return NextResponse.json(
      { error: "Ukuran konten website terlalu besar" },
      { status: 400 }
    );
  }

  const updated = await prisma.card.update({
    where: { id },
    data: {
      enableWebsite: parsed.data.enableWebsite,
      websiteConfig: serialized,
      ...(normalizedSubdomain !== undefined ? { subdomain: normalizedSubdomain } : {}),
      ...(normalizedCustomDomain !== undefined ? { customDomain: normalizedCustomDomain } : {}),
      ...(parsed.data.seoTitle !== undefined ? { seoTitle: parsed.data.seoTitle.trim() } : {}),
      ...(parsed.data.seoDescription !== undefined
        ? { seoDescription: parsed.data.seoDescription.trim() }
        : {}),
      ...(parsed.data.seoKeywords !== undefined
        ? { seoKeywords: parsed.data.seoKeywords.trim() }
        : {}),
    },
    select: {
      id: true,
      enableWebsite: true,
      subdomain: true,
      customDomain: true,
      seoTitle: true,
      seoDescription: true,
      seoKeywords: true,
      websiteConfig: true,
    },
  });

  return NextResponse.json({
    enableWebsite: updated.enableWebsite,
    subdomain: updated.subdomain || "",
    customDomain: updated.customDomain || "",
    seoTitle: updated.seoTitle,
    seoDescription: updated.seoDescription,
    seoKeywords: updated.seoKeywords,
    config: parsed.data.config,
  });
}
