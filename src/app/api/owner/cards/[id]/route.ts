import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const socialSchema = z.object({
  platform: z.string().min(1),
  label: z.string().min(1),
  url: z.string().min(1),
});

const productSchema = z.object({
  name: z.string().min(1),
  category: z.string().default("Umum"),
  price: z.number().int().min(0).default(0),
  description: z.string().default(""),
  imageUrl: z.string().default(""),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

const updateCardSchema = z.object({
  businessName: z.string().min(1, "Nama usaha wajib diisi").max(120),
  tagline: z.string().max(160).default(""),
  description: z.string().max(600).default(""),
  logoUrl: z.string().default(""),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563eb"),
  theme: z.enum(["clean", "dark", "warm"]).default("clean"),

  showGoogleReview: z.boolean().default(true),
  googleReviewUrl: z.string().default(""),
  googleReviewText: z.string().max(100).default("Beri Ulasan Bintang 5 di Google"),

  showWifi: z.boolean().default(false),
  wifiSsid: z.string().max(80).default(""),
  wifiPassword: z.string().max(80).default(""),
  wifiSecurity: z.enum(["WPA", "WEP", "nopass"]).default("WPA"),

  showContact: z.boolean().default(true),
  whatsappNumber: z.string().max(30).default(""),
  whatsappMessage: z.string().max(300).default(""),
  address: z.string().max(300).default(""),
  mapsUrl: z.string().default(""),

  showSocials: z.boolean().default(true),
  showCatalog: z.boolean().default(true),
  catalogTitle: z.string().max(100).default("Katalog Produk & Menu"),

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

    const { socials, products, ...cardFields } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.socialLink.deleteMany({ where: { cardId: id } });
      await tx.productItem.deleteMany({ where: { cardId: id } });

      return tx.card.update({
        where: { id },
        data: {
          ...cardFields,
          socials: {
            create: socials.map((s, idx) => ({
              platform: s.platform,
              label: s.label.trim(),
              url: s.url.trim(),
              sortOrder: idx,
            })),
          },
          products: {
            create: products.map((p, idx) => ({
              name: p.name.trim(),
              category: p.category.trim() || "Umum",
              price: p.price,
              description: p.description.trim(),
              imageUrl: p.imageUrl.trim(),
              isAvailable: p.isAvailable,
              isFeatured: p.isFeatured,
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
