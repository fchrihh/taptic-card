import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePosAccess } from "@/lib/pos-auth";

const saveWebsiteSchema = z.object({
  enableWebsite: z.boolean(),
  config: z.object({
    preset: z.enum(["clean", "warm", "dark", "vibrant", "editorial"]),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    bgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    font: z.enum(["sans", "serif", "rounded"]),
    buttonStyle: z.enum(["pill", "rounded", "sharp"]),
    navCtaText: z.string().max(40).default(""),
    navCtaUrl: z.string().max(300).default(""),
    blocks: z.array(z.record(z.any())).max(30),
  }),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requirePosAccess(id);
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  const parsed = saveWebsiteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Konfigurasi website tidak valid" },
      { status: 400 }
    );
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
    },
    select: {
      id: true,
      enableWebsite: true,
      websiteConfig: true,
    },
  });

  return NextResponse.json({
    enableWebsite: updated.enableWebsite,
    config: parsed.data.config,
  });
}
