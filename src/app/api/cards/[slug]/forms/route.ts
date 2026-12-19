import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isCardPro } from "@/lib/plans";
import { enforceRateLimit } from "@/lib/rate-limit";
import { isEmailConfigured, sendFormSubmissionEmail } from "@/lib/email";

const submitFormSchema = z.object({
  formTitle: z.string().trim().min(1).max(150).default("Formulir Website"),
  entries: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(100),
        value: z.string().trim().max(2000),
      })
    )
    .min(1, "Formulir tidak boleh kosong")
    .max(20),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const limited = enforceRateLimit(request, "public-form-submit", {
    limit: 10,
    windowMs: 10 * 60 * 1000,
    message: "Terlalu banyak pengiriman formulir. Coba lagi beberapa menit lagi.",
  });
  if (limited) return limited;

  const { slug } = await context.params;
  const cleanSlug = slug.trim().toLowerCase();

  const card = await prisma.card.findFirst({
    where: {
      OR: [{ slug: cleanSlug }, { customSlug: cleanSlug }, { subdomain: cleanSlug }],
    },
    select: {
      id: true,
      businessName: true,
      status: true,
      plan: true,
      planExpiresAt: true,
      owner: { select: { name: true, email: true } },
    },
  });

  if (!card || card.status !== "ACTIVE" || !isCardPro(card)) {
    return NextResponse.json({ error: "Website tidak ditemukan" }, { status: 404 });
  }

  const parsed = submitFormSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data formulir tidak valid" },
      { status: 400 }
    );
  }

  const nonEmptyEntries = parsed.data.entries.filter((e) => e.value.trim().length > 0);
  if (nonEmptyEntries.length === 0) {
    return NextResponse.json({ error: "Mohon lengkapi isi formulir terlebih dahulu." }, { status: 400 });
  }

  // Extract sender name & contact heuristically for quick inbox summary
  const nameEntry = nonEmptyEntries.find((e) => /nama/i.test(e.label)) || nonEmptyEntries[0];
  const contactEntry = nonEmptyEntries.find((e) => /wa|whatsapp|hp|telp|phone|email/i.test(e.label));

  const senderName = (nameEntry?.value || "").slice(0, 120);
  const senderContact = (contactEntry?.value || "").slice(0, 120);

  const submission = await prisma.formSubmission.create({
    data: {
      cardId: card.id,
      formTitle: parsed.data.formTitle,
      senderName,
      senderContact,
      payload: JSON.stringify(nonEmptyEntries),
      status: "NEW",
    },
    select: { id: true, createdAt: true },
  });

  // Notify owner via email (Zoho Mail / Resend) non-blocking
  if (card.owner?.email && isEmailConfigured()) {
    sendFormSubmissionEmail({
      toEmail: card.owner.email,
      ownerName: card.owner.name || "Owner",
      businessName: card.businessName || "TapTic",
      formTitle: parsed.data.formTitle,
      senderName,
      senderContact,
      entries: nonEmptyEntries,
    }).catch(() => {});
  }

  return NextResponse.json({
    ok: true,
    id: submission.id,
    message: "Pesan Anda berhasil dikirim! Tim kami akan segera menghubungi Anda.",
  });
}
